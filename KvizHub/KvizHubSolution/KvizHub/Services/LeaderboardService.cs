using KvizHub.Data;
using KvizHub.Dtos.Leaderboard;
using KvizHub.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace KvizHub.Services
{
	public class LeaderboardService : ILeaderboardService
	{
		private readonly KvizHubDbContext _db;
		public LeaderboardService(KvizHubDbContext db) => _db = db;

		public async Task<LeaderboardResponseDto> GetAsync(int quizId, string? period, int? meUserId)
		{
			var (from, normalized) = ResolvePeriod(period);

			var q = _db.QuizAttempts
				.AsNoTracking()
				.Include(a => a.User)
				.Where(a => a.QuizId == quizId);

			q = q.Where(a => a.FinishedAt > a.StartedAt);

			if (from.HasValue)
				q = q.Where(a => a.FinishedAt >= from.Value);

			var rows = await q
				.Select(a => new Row
				{
					UserId = a.UserId,
					Username = a.User.Username,
					Score = a.Score,
					DurationSeconds = EF.Functions.DateDiffSecond(a.StartedAt, a.FinishedAt),
					FinishedAt = a.FinishedAt
				})
				.ToListAsync();

			var bestPerUser = rows
				.GroupBy(r => r.UserId)
				.Select(g => g
					.OrderByDescending(x => x.Score)
					.ThenBy(x => x.DurationSeconds)
					.ThenBy(x => x.FinishedAt)
					.First())
				.ToList();

			var ordered = bestPerUser
				.OrderByDescending(x => x.Score)
				.ThenBy(x => x.DurationSeconds)
				.ThenBy(x => x.FinishedAt)
				.ToList();

			var entries = new List<LeaderboardEntryDto>(ordered.Count);
			int rank = 1;
			foreach (var r in ordered)
			{
				entries.Add(new LeaderboardEntryDto
				{
					Rank = rank++,
					UserId = r.UserId,
					Username = r.Username,
					Score = r.Score,
					DurationSeconds = r.DurationSeconds,
					FinishedAt = r.FinishedAt
				});
			}

			LeaderboardEntryDto? meEntry = null;
			if (meUserId.HasValue)
				meEntry = entries.FirstOrDefault(e => e.UserId == meUserId.Value);

			return new LeaderboardResponseDto
			{
				QuizId = quizId,
				Period = normalized,
				Entries = entries,
				Me = meEntry
			};
		}

		public async Task<LeaderboardEntryDto?> GetMyRankAsync(int quizId, string? period, int meUserId)
		{
			var res = await GetAsync(quizId, period, meUserId);
			return res.Me;
		}

		private static (DateTime? from, string normalized) ResolvePeriod(string? period)
		{
			if (string.Equals(period, "weekly", StringComparison.OrdinalIgnoreCase))
				return (DateTime.UtcNow.AddDays(-7), "weekly");

			if (string.Equals(period, "monthly", StringComparison.OrdinalIgnoreCase))
				return (DateTime.UtcNow.AddDays(-30), "monthly");

			return (null, "all");
		}

		private sealed class Row
		{
			public int UserId { get; set; }
			public string Username { get; set; } = default!;
			public int Score { get; set; }
			public int DurationSeconds { get; set; }
			public DateTime FinishedAt { get; set; }
		}
	}
}
