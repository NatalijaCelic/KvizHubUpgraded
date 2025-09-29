using KvizHub.Dtos.Quiz;

namespace KvizHub.Services.Interfaces
{
	public interface IQuizService
	{
		Task<List<QuizListDto>> GetListAsync(string? category, string? difficulty, string? q);
		Task<QuizDetailsDto?> GetDetailsAsync(int id);

		Task<(bool ok, int id, string? error)> CreateAsync(QuizCreateDto dto);
		Task<(bool ok, bool notFound, string? error)> UpdateMetaAsync(int id, QuizUpdateDto dto);
		Task<(bool ok, string? error)> UpdateQuestionAsync(int quizId, int questionId, QuestionCreateDto dto, bool resetAttempts);
		Task<(bool ok, int id, string? error)> CreateQuestionAsync(int quizId, QuestionCreateDto dto, bool resetAttempts);
		Task<(bool ok, bool notFound, string? error)> DeleteAsync(int quizId);
		Task<List<string>> GetCategoriesAsync();
	}
}
