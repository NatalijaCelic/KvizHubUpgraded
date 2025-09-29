using KvizHub.Data;
using KvizHub.Domain;
using KvizHub.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;


namespace KvizHub.Repositories.Implementations
{
	public class AttemptRepository : IAttemptRepository
	{
		private readonly KvizHubDbContext _db;
		public AttemptRepository(KvizHubDbContext db) => _db = db;

		public Task<QuizAttempt?> GetByIdAsync(int id, bool withAnswers = false)
		{
			IQueryable<QuizAttempt> q = _db.QuizAttempts;
			if (withAnswers)
				q = q.Include(a => a.Answers).ThenInclude(a => a.SelectedOptions);
			return q.FirstOrDefaultAsync(x => x.Id == id);
		}

		public Task<List<QuizAttempt>> GetUserAttemptsAsync(int userId, int? quizId = null)
		{
			var q = _db.QuizAttempts.Where(x => x.UserId == userId);
			if (quizId.HasValue) q = q.Where(x => x.QuizId == quizId.Value);
			return q.OrderByDescending(x => x.StartedAt).ToListAsync();
		}

		public async Task AddAsync(QuizAttempt attempt) => await _db.QuizAttempts.AddAsync(attempt);

		public Task SaveAsync() => _db.SaveChangesAsync();

		public Task<List<QuizAttempt>> GetUserAttemptsWithQuizAsync(int userId, int? quizId = null)
		{
			var q = _db.QuizAttempts
				.AsNoTracking()
				.Include(a => a.Quiz)
					.ThenInclude(qz => qz.Questions)
				.Where(a => a.UserId == userId);

			if (quizId.HasValue) q = q.Where(a => a.QuizId == quizId.Value);

			return q.OrderByDescending(a => a.StartedAt).ToListAsync();
		}

	}
}