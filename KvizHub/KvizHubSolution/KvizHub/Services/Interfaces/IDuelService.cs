using KvizHub.Dtos.Duels;

namespace KvizHub.Services.Interfaces
{
	public interface IDuelService
	{
		Task<List<MyDuelSummaryDto>> GetMyAsync(int userId, int? quizId = null);
		Task<LiveMatchDetailsDto> GetDetailsAsync(int matchId, int userId); // ⬅️ NOVO

	}
}
