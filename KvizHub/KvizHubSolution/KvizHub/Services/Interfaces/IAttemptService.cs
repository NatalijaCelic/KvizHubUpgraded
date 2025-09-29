using KvizHub.Dtos.Attempts;

namespace KvizHub.Services.Interfaces
{
	public interface IAttemptService
	{
			Task<StartAttemptResponseDto> StartAsync(int quizId, int userId);
			Task<AttemptResultDto> SubmitAsync(int attemptId, int userId, SubmitAttemptDto dto);
			Task<List<object>> GetMyAsync(int userId, int? quizId);
			Task<AttemptDetailsDto> GetDetailsAsync(int attemptId, int userId);
			Task<List<AttemptSummaryDto>> GetMySummariesAsync(int userId, int? quizId);
			Task<List<AttemptAdminSummaryDto>> GetAllSummariesAsync(int? quizId, int? userId, string? q);

	}
}
