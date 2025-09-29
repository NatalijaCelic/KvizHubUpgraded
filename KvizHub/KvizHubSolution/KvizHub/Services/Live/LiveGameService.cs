using System.Collections.Concurrent;
using KvizHub.Hubs;
using KvizHub.Repositories.Interfaces;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.DependencyInjection;
using KvizHub.Data;
using KvizHub.Domain;
using Microsoft.EntityFrameworkCore;
using KvizHub.Dtos.Live;


namespace KvizHub.Services.Live
{
	public class LiveGameService : ILiveGameService
	{
		private readonly IServiceScopeFactory _scopeFactory;
		private readonly IHubContext<LiveHub> _hub;
		private readonly ConcurrentDictionary<string, LiveRoom> _rooms = new();

		public LiveGameService(IServiceScopeFactory scopeFactory, IHubContext<LiveHub> hub)
		{
			_scopeFactory = scopeFactory;
			_hub = hub;
		}

		public (string code, LiveRoom room) CreateRoom(int quizId, int hostUserId, string hostName, int secondsPerQuestion)
		{
			using var scope = _scopeFactory.CreateScope();
			var quizzes = scope.ServiceProvider.GetRequiredService<IQuizRepository>();
			var quiz = quizzes.GetByIdAsync(quizId, withQuestions: true).GetAwaiter().GetResult()
					   ?? throw new ArgumentException("Quiz not found.");

			var code = GenerateCode();
			var room = new LiveRoom
			{
				Code = code,
				QuizId = quiz.Id,
				HostUserId = hostUserId,
				HostName = hostName,
				SecondsPerQuestion = secondsPerQuestion,
				Questions = quiz.Questions.Select(q => new LiveQuestion
				{
					Id = q.Id,
					Type = q.Type,
					Text = q.Text,
					Options = q.Options.Select(o => new LiveOption
					{
						Id = o.Id,
						Text = o.Text,
						IsCorrect = o.IsCorrect
					}).ToList(),
					CorrectTextAnswer = q.CorrectTextAnswer
				}).ToList()
			};

			_rooms[code] = room;
			return (code, room);
		}

		public LiveRoom Get(string code)
		{
			if (_rooms.TryGetValue(code, out var room)) return room;
			throw new KeyNotFoundException("Room not found");
		}

		public bool Remove(string code) => _rooms.TryRemove(code, out _);

		public async Task RunGameAsync(string code)
		{
			var room = Get(code);

			lock (room.Gate)
			{
				if (room.State != LiveRoomState.Lobby) return;
				room.State = LiveRoomState.Countdown;
			}

			// COUNTDOWN
			var startAt = DateTime.UtcNow.AddSeconds(20);
			await _hub.Clients.Group(code).SendAsync("Countdown", new { startAtUtc = startAt });

			await Task.Delay(TimeSpan.FromSeconds(20));

			await EnsureAttemptsCreatedAsync(code);


			// RESET i start
			lock (room.Gate)
			{
				room.StartedAtUtc = DateTime.UtcNow;
				room.State = LiveRoomState.InProgress;
				room.CurrentIndex = -1;
				room.AwardedQuestionIds.Clear();
				foreach (var p in room.Players.Values)
				{
					p.Score = 0;
					p.AnsweredAt.Clear();
					p.CorrectAnsweredQIds.Clear();
				}
			}

			for (var i = 0; i < room.Questions.Count; i++)
			{
				StartQuestionInternal(room, i);

				var q = room.Questions[i];
				await _hub.Clients.Group(code).SendAsync("QuestionStarted", new
				{
					index = i + 1,
					total = room.Questions.Count,
					questionId = q.Id,
					type = q.Type,
					text = q.Text,
					options = q.Type == "text"
						? Array.Empty<object>()
						: q.Options.Select(o => (object)new { id = o.Id, text = o.Text }).ToArray(),
					endsAtUtc = room.EndsAtUtc
				});

				try
				{
					var cts = room.CurrentQuestionCts;
					if (cts != null)
						await Task.Delay(TimeSpan.FromSeconds(room.SecondsPerQuestion), cts.Token);
					else
						await Task.Delay(TimeSpan.FromSeconds(room.SecondsPerQuestion));
				}
				catch (TaskCanceledException)
				{
					// normalno – prekinuto jer je neko tačno odgovorio ili su svi submitovali
				}

				lock (room.Gate)
				{
					AwardPointsForQuestion(room, q.Id);

					room.CurrentQuestionCts?.Dispose();
					room.CurrentQuestionCts = null;
				}

				var lb = MakeLeaderboard(room);
				await _hub.Clients.Group(code).SendAsync("QuestionEnded", new { index = i + 1, leaderboard = lb });
			}

			lock (room.Gate) room.State = LiveRoomState.Finished;

			var finalLb = MakeLeaderboard(room);
			var winner = finalLb.Players.FirstOrDefault();
			await _hub.Clients.Group(code).SendAsync("MatchOver",
				new { leaderboard = finalLb, winnerUserId = winner?.UserId });
			await PersistMatchAsync(room, finalLb);
			await FinalizeAttemptsAsync(code);

		}

		private static void StartQuestionInternal(LiveRoom room, int index)
		{
			lock (room.Gate)
			{
				room.CurrentIndex = index;
				room.EndsAtUtc = DateTime.UtcNow.AddSeconds(room.SecondsPerQuestion);
				// AwardedQuestionIds koristi kao set: nema tekućeg Q → nije dodijeljen

				room.SubmittedThisQuestion.Clear();

				room.CurrentQuestionCts?.Cancel();
				room.CurrentQuestionCts?.Dispose();
				room.CurrentQuestionCts = new CancellationTokenSource();
			}
		}

		private static LeaderboardDto MakeLeaderboard(LiveRoom room)
		{
			var list = room.Players.Values
				.OrderByDescending(p => p.Score)
				.Select(p => new LeaderboardPlayerDto(p.UserId, p.Username, p.Score))
				.ToList();

			return new LeaderboardDto(list);
		}

		private static string GenerateCode()
		{
			const string chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
			var r = new Random();
			return new string(Enumerable.Range(0, 6)
				.Select(_ => chars[r.Next(chars.Length)]).ToArray());
		}

		public async Task EnsureAttemptsCreatedAsync(string code)
		{
			var room = Get(code);

			List<(int userId, int? attemptId)> players;
			lock (room.Gate)
			{
				players = room.Players.Values.Select(p => (p.UserId, p.AttemptId)).ToList();
			}

			using var scope = _scopeFactory.CreateScope();
			var db = scope.ServiceProvider.GetRequiredService<KvizHubDbContext>();

			var now = DateTime.UtcNow;
			var toCreate = new List<QuizAttempt>();

			foreach (var (userId, attemptId) in players)
			{
				if (attemptId.HasValue) continue;
				toCreate.Add(new QuizAttempt
				{
					QuizId = room.QuizId,
					UserId = userId,
					StartedAt = now,
					FinishedAt = now,
					Score = 0
				});
			}

			if (toCreate.Count > 0)
			{
				db.QuizAttempts.AddRange(toCreate);
				await db.SaveChangesAsync();

				lock (room.Gate)
				{
					foreach (var a in toCreate)
					{
						if (room.Players.TryGetValue(a.UserId, out var pl))
							pl.AttemptId = a.Id;
					}
				}
			}
		}

		public async Task PersistAnswerAsync(string code, int userId, int questionId, List<int>? selectedOptionIds, string? textAnswer)
		{
			var room = Get(code);

			int? attemptId = null;
			HashSet<int> validOptionIds;
			lock (room.Gate)
			{
				if (!room.Players.TryGetValue(userId, out var pl) || !pl.AttemptId.HasValue)
					return;

				attemptId = pl.AttemptId.Value;
				var q = room.Questions[room.CurrentIndex];
				if (q.Id != questionId) return; 

				validOptionIds = q.Options.Select(o => o.Id).ToHashSet();
			}

			using var scope = _scopeFactory.CreateScope();
			var db = scope.ServiceProvider.GetRequiredService<KvizHubDbContext>();

			var exists = await db.AttemptAnswers
				.AsNoTracking()
				.AnyAsync(a => a.QuizAttemptId == attemptId && a.QuestionId == questionId);

			if (exists) return;

			var ans = new AttemptAnswer
			{
				QuizAttemptId = attemptId!.Value,
				QuestionId = questionId,
				TextAnswer = textAnswer
			};

			db.AttemptAnswers.Add(ans);

			var chosen = (selectedOptionIds ?? new List<int>())
				.Distinct()
				.Where(validOptionIds.Contains)
				.ToList();

			foreach (var oid in chosen)
			{
				db.AttemptAnswerOptions.Add(new AttemptAnswerOption
				{
					AttemptAnswer = ans,
					OptionId = oid
				});
			}

			await db.SaveChangesAsync();
		}


		public async Task FinalizeAttemptsAsync(string code)
		{
			var room = Get(code);

			List<(int attemptId, int score)> toFinalize;
			lock (room.Gate)
			{
				toFinalize = room.Players.Values
					.Where(p => p.AttemptId.HasValue)
					.Select(p => (p.AttemptId!.Value, p.Score))
					.ToList();
			}

			if (toFinalize.Count == 0) return;

			using var scope = _scopeFactory.CreateScope();
			var db = scope.ServiceProvider.GetRequiredService<KvizHubDbContext>();
			var now = DateTime.UtcNow;

			foreach (var (attemptId, score) in toFinalize)
			{
				var a = await db.QuizAttempts.FindAsync(attemptId);
				if (a is null) continue;
				a.FinishedAt = now;
				a.Score = score; 
			}

			await db.SaveChangesAsync();
		}

		public List<LiveRoomSummaryDto> ListOpenRooms(int? quizId = null)
		{
			var snapshot = _rooms.Values
				.Where(r => r.State == LiveRoomState.Lobby || r.State == LiveRoomState.Countdown);

			if (quizId.HasValue) snapshot = snapshot.Where(r => r.QuizId == quizId.Value);

			return snapshot
				.Select(r => new LiveRoomSummaryDto(
					r.Code,
					r.QuizId,
					r.HostName,
					r.Players.Count,
					r.State.ToString(),
					r.SecondsPerQuestion
				))
				.OrderByDescending(x => x.PlayerCount)
				.ToList();
		}

		private async Task PersistMatchAsync(LiveRoom room, LeaderboardDto finalLb)
		{
			using var scope = _scopeFactory.CreateScope();
			var duels = scope.ServiceProvider.GetRequiredService<IDuelRepository>();
			var db = scope.ServiceProvider.GetRequiredService<KvizHubDbContext>();

			var bestScore = room.Players.Values.Max(p => p.Score);
			DateTime MinLastCorrect(LivePlayer p)
				=> p.AnsweredAt.Values.DefaultIfEmpty(DateTime.MaxValue).Max(); 
			var minLast = room.Players.Values.Where(p => p.Score == bestScore)
							.Select(MinLastCorrect).DefaultIfEmpty(DateTime.MaxValue).Min();

			var match = new DuelMatch
			{
				RoomCode = room.Code,
				QuizId = room.QuizId,
				StartedAt = room.StartedAtUtc ?? DateTime.UtcNow, 
				FinishedAt = DateTime.UtcNow,
				Players = room.Players.Values.Select(p => new DuelMatchPlayer
				{
					UserId = p.UserId,
					Username = p.Username,
					Score = p.Score,
					IsWinner = p.Score == bestScore && MinLastCorrect(p) == minLast
				}).ToList()
			};

			await duels.AddAsync(match);
			await duels.SaveAsync();
		}

		private static void AwardPointsForQuestion(LiveRoom room, int questionId)
		{
			var correctPlayers = room.Players.Values
				.Where(p => p.CorrectAnsweredQIds.Contains(questionId))
				.ToList();

			foreach (var p in correctPlayers)
				p.Score += 1;

			if (correctPlayers.Count >= 2)
			{
				var fastest = correctPlayers
					.OrderBy(p => p.AnsweredAt.TryGetValue(questionId, out var t) ? t : DateTime.MaxValue)
					.First();
				fastest.Score += 1;
			}
		}

	}
}
