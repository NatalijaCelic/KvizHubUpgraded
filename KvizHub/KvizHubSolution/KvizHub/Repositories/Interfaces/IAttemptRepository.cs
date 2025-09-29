using KvizHub.Domain;

namespace KvizHub.Repositories.Interfaces
{
	public interface IAttemptRepository
	{
		Task<QuizAttempt?> GetByIdAsync(int id, bool withAnswers = false);
		Task AddAsync(QuizAttempt attempt);
		Task<List<QuizAttempt>> GetUserAttemptsAsync(int userId, int? quizId = null);
		Task SaveAsync();
		Task<List<QuizAttempt>> GetUserAttemptsWithQuizAsync(int userId, int? quizId = null);
	}

}
