using KvizHub.Dtos.Leaderboard;

namespace KvizHub.Services.Interfaces
{
	public interface ILeaderboardService
	{
		Task<LeaderboardResponseDto> GetAsync(int quizId, string? period, int? meUserId);
		Task<LeaderboardEntryDto?> GetMyRankAsync(int quizId, string? period, int meUserId);
	}
}
