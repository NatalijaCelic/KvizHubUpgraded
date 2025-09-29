using KvizHub.Domain;

public interface IQuizRepository
{
	Task<Quiz?> GetByIdAsync(int id, bool withQuestions = false);
	Task<List<Quiz>> GetListAsync(string? category, string? difficulty, string? q);
	Task AddAsync(Quiz quiz);
	Task SaveAsync();
	Task<Question?> GetQuestionAsync(int questionId, bool withOptions = false);
	Task<bool> QuestionHasAnswersAsync(int questionId);
	Task<List<string>> GetDistinctCategoriesAsync();
}
