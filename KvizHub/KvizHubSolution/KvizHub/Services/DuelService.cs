using KvizHub.Data;
using KvizHub.Dtos.Duels;
using KvizHub.Repositories.Interfaces;
using KvizHub.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace KvizHub.Services
{
	public class DuelService : IDuelService
	{
		private readonly KvizHubDbContext _db;
		private readonly IDuelRepository _duels;

		public DuelService(KvizHubDbContext db, IDuelRepository duels)
		{
			_db = db; _duels = duels;
		}

		public async Task<List<MyDuelSummaryDto>> GetMyAsync(int userId, int? quizId = null)
		{
			var list = await _duels.GetUserDuelsAsync(userId);

			var quizTitles = await _db.Quizzes
				.Where(q => list.Select(m => m.QuizId).Contains(q.Id))
				.Select(q => new { q.Id, q.Title })
				.ToDictionaryAsync(x => x.Id, x => x.Title);

			var result = new List<MyDuelSummaryDto>(list.Count);

			foreach (var m in list)
			{
				if (quizId.HasValue && m.QuizId != quizId.Value) continue;

				var me = m.Players.First(p => p.UserId == userId);
				var opponents = m.Players.Where(p => p.UserId != userId)
										 .Select(p => p.Username)
										 .ToArray();

				result.Add(new MyDuelSummaryDto
				{
					MatchId = m.Id,
					QuizId = m.QuizId,
					QuizTitle = quizTitles.TryGetValue(m.QuizId, out var t) ? t : "(quiz)",
					StartedAt = m.StartedAt,
					Score = me.Score,
					IsWinner = me.IsWinner,
					Opponents = string.Join(", ", opponents)
				});
			}

			return result;
		}

		public async Task<LiveMatchDetailsDto> GetDetailsAsync(int matchId, int userId)
		{
			// Preko repozitorijuma povuci duel sa igračima
			var m = await _duels.GetByIdAsync(matchId)
					?? throw new ArgumentException("Match not found.");

			// Dozvoli čitanje samo učesnicima
			if (!m.Players.Any(p => p.UserId == userId))
				throw new UnauthorizedAccessException();

			// Donesi naziv kviza
			var quiz = await _db.Quizzes.AsNoTracking()
						.FirstOrDefaultAsync(q => q.Id == m.QuizId);

			var duration = (int)(m.FinishedAt - m.StartedAt).TotalSeconds;
			if (duration < 0) duration = 0;

			var winner = m.Players
				.OrderByDescending(p => p.Score)
				.FirstOrDefault();

			var questionCount = await _db.Questions
				.AsNoTracking()
				.CountAsync(q => q.QuizId == m.QuizId);


			return new LiveMatchDetailsDto
			{
				MatchId = m.Id,
				QuizId = m.QuizId,
				QuizTitle = quiz?.Title ?? "(quiz)",
				PlayedAt = m.StartedAt,
				QuestionCount = questionCount,
				DurationSeconds = duration,
				WinnerUserId = winner?.UserId,
				Players = m.Players
					.Select(p => new LiveOpponentDto
					{
						UserId = p.UserId,
						Username = p.Username,
						Score = p.Score
					})
					.ToList()
			};
		}
	}
}
