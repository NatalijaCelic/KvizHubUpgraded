using System.Security.Claims;
using KvizHub.Dtos.Live;
using KvizHub.Services.Live;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace KvizHub.Hubs
{
	[Authorize]
	public class LiveHub : Hub
	{
		private readonly ILiveGameService _live;

		public LiveHub(ILiveGameService live) => _live = live;

		public Task<List<LiveRoomSummaryDto>> ListRooms(int? quizId)
	=> Task.FromResult(_live.ListOpenRooms(quizId));

		private (int userId, string name, bool isAdmin) GetAuth()
		{
			var user = Context.User;
			if (user?.Identity?.IsAuthenticated != true)
				throw new HubException("Unauthenticated.");

			var idStr =
				user.FindFirst("sub")?.Value ??
				user.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
				?? throw new HubException("Unauthenticated.");

			if (!int.TryParse(idStr, out var uid))
				throw new HubException("Bad user id.");

			var name =
				user.Identity?.Name ??
				user.FindFirst("unique_name")?.Value ??
				$"user{uid}";

			var role =
				user.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value ??
				user.FindFirst("http://schemas.microsoft.com/ws/2008/06/identity/claims/role")?.Value ??
				"";

			var isAdmin = string.Equals(role, "Admin", StringComparison.OrdinalIgnoreCase);
			return (uid, name, isAdmin);
		}


		public override async Task OnDisconnectedAsync(Exception? exception)
		{
			await base.OnDisconnectedAsync(exception);
		}
		public async Task<string> CreateRoom(int quizId, int secondsPerQuestion = 20)
		{
			var (uid, name, _isAdmin) = GetAuth();

			var created = _live.CreateRoom(quizId, uid, name, secondsPerQuestion);
			var code = created.code;
			var room = created.room;

			await Groups.AddToGroupAsync(Context.ConnectionId, code);

			lock (room.Gate)
			{
				room.Players[uid] = new LivePlayer
				{
					UserId = uid,
					Username = name,
					ConnectionId = Context.ConnectionId,
					Score = 0
				};
			}

			await Clients.Caller.SendAsync("RoomCreated", new { code, quizId });
			return code;
		}

		// drugi igrač ulazi
		public async Task Join(string code)
		{
			var (uid, name, _) = GetAuth();
			var room = _live.Get(code);

			await Groups.AddToGroupAsync(Context.ConnectionId, code);

			bool shouldStart = false;
			List<object> playersSnapshot;

			lock (room.Gate)
			{
				if (!room.Players.ContainsKey(uid))
				{
					room.Players[uid] = new LivePlayer
					{
						UserId = uid,
						Username = name,
						ConnectionId = Context.ConnectionId,
						Score = 0
					};
				}

				shouldStart = room.State == LiveRoomState.Lobby && room.Players.Count >= 2;

				playersSnapshot = room.Players.Values
					.Select(p => (object)new { userId = p.UserId, username = p.Username })
					.ToList();
			}

			await Clients.Group(code).SendAsync("PlayerJoined",
				new { userId = uid, username = name, players = playersSnapshot });

			if (shouldStart)
			{
				_ = _live.RunGameAsync(code);
			}
		}

		public class SubmitPayload
		{
			public int QuestionId { get; set; }
			public List<int>? SelectedOptionIds { get; set; }
			public string? TextAnswer { get; set; }
		}

		public async Task SubmitAnswer(string code, SubmitPayload p)
		{
			var (uid, _, _) = GetAuth();
			var room = _live.Get(code);

			bool endEarly = false;
			CancellationTokenSource? ctsToCancel = null;

			lock (room.Gate)
			{
				if (room.State != LiveRoomState.InProgress || room.CurrentIndex < 0) return;

				var q = room.Questions[room.CurrentIndex];
				if (q.Id != p.QuestionId) return;

				if (room.EndsAtUtc.HasValue && DateTime.UtcNow > room.EndsAtUtc.Value) return;

				// zabilježi da je ovaj igrač predao (samo jednom)
				if (!room.SubmittedThisQuestion.Contains(uid))
					room.SubmittedThisQuestion.Add(uid);

				// provjerava se tacnost, ali se poeni jos ne dodaju
				bool isCorrect = q.Type switch
				{
					"single" or "tf" => SingleOrTfCorrect(q, p.SelectedOptionIds),
					"multiple" => MultipleCorrect(q, p.SelectedOptionIds),
					"text" => string.Equals(
						(q.CorrectTextAnswer ?? "").Trim(),
						(p.TextAnswer ?? "").Trim(),
						StringComparison.OrdinalIgnoreCase),
					_ => false
				};

				// upiši evidenciju o tačnom odgovoru i vremenu (samo prvi put za ovog igrača i ovo pitanje)
				if (isCorrect && room.Players.TryGetValue(uid, out var pl))
				{
					if (!pl.CorrectAnsweredQIds.Contains(q.Id))
						pl.CorrectAnsweredQIds.Add(q.Id);

					if (!pl.AnsweredAt.ContainsKey(q.Id))
						pl.AnsweredAt[q.Id] = DateTime.UtcNow;
				}

				//RANI PREKID SAMO KAD SVI AKTIVNI PREDJU (ili će tajmer isteći sam)
				int connected = room.Players.Values.Count(p2 => !string.IsNullOrEmpty(p2.ConnectionId));
				if (connected >= 2 && room.SubmittedThisQuestion.Count >= connected)
				{
					endEarly = true;
					ctsToCancel = room.CurrentQuestionCts;
				}
			}

			// trajno sačuvaj odgovor
			await _live.PersistAnswerAsync(code, uid, p.QuestionId, p.SelectedOptionIds, p.TextAnswer);

			// ako su svi predali – prekini čekanje
			if (endEarly) ctsToCancel?.Cancel();

			static bool SingleOrTfCorrect(LiveQuestion q, List<int>? chosenIds)
			{
				var correctId = q.Options.Where(o => o.IsCorrect).Select(o => o.Id).SingleOrDefault();
				var chosen = chosenIds?.SingleOrDefault();
				return chosen.HasValue && chosen.Value == correctId;
			}

			static bool MultipleCorrect(LiveQuestion q, List<int>? chosenIds)
			{
				var correct = q.Options.Where(o => o.IsCorrect).Select(o => o.Id).OrderBy(x => x).ToArray();
				var chosen = (chosenIds ?? new List<int>()).Distinct().OrderBy(x => x).ToArray();
				return correct.SequenceEqual(chosen);
			}
		}



	}
}
