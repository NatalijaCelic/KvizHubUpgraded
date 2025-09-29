using KvizHub.Data;
using KvizHub.Domain;
using Microsoft.EntityFrameworkCore;

public class QuizRepository : IQuizRepository
{
	private readonly KvizHubDbContext _db;
	public QuizRepository(KvizHubDbContext db) => _db = db;

	public Task<Quiz?> GetByIdAsync(int id, bool withQuestions = false)
	{
		IQueryable<Quiz> query = _db.Quizzes;
		if (withQuestions)
			query = query.Include(x => x.Questions).ThenInclude(q => q.Options);
		return query.FirstOrDefaultAsync(x => x.Id == id);
	}

	public Task<List<Quiz>> GetListAsync(string? category, string? difficulty, string? s)
	{
		var q = _db.Quizzes
			.Include(x => x.Questions) // to daje QuestionCount
			.AsQueryable();

		if (!string.IsNullOrWhiteSpace(category)) q = q.Where(x => x.Category == category);
		if (!string.IsNullOrWhiteSpace(difficulty)) q = q.Where(x => x.Difficulty == difficulty);
		if (!string.IsNullOrWhiteSpace(s)) q = q.Where(x => x.Title.Contains(s));

		return q.OrderBy(x => x.Title).ToListAsync();
	}

	public async Task AddAsync(Quiz quiz) => await _db.Quizzes.AddAsync(quiz);

	public Task SaveAsync() => _db.SaveChangesAsync();

	public Task<Question?> GetQuestionAsync(int id, bool withOptions = false)
	{
		IQueryable<Question> q = _db.Questions;
		if (withOptions) q = q.Include(x => x.Options);
		return q.FirstOrDefaultAsync(x => x.Id == id);
	}

	public Task<bool> QuestionHasAnswersAsync(int questionId)
		=> _db.AttemptAnswers.AnyAsync(a => a.QuestionId == questionId);

	public async Task<List<string>> GetDistinctCategoriesAsync()
	{
		return await _db.Quizzes
			.Select(q => q.Category)
			.Where(c => !string.IsNullOrEmpty(c))
			.Distinct()
			.OrderBy(c => c)
			.ToListAsync();
	}
}
