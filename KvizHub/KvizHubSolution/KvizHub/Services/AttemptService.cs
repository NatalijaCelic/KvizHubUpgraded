using KvizHub.Data;
using KvizHub.Domain;
using KvizHub.Dtos.Attempts;
using KvizHub.Repositories.Interfaces;
using KvizHub.Services.Interfaces;
using Microsoft.EntityFrameworkCore;


namespace KvizHub.Services
{
	public class AttemptService : IAttemptService
	{
		private readonly KvizHubDbContext _db;
		private readonly IQuizRepository _quizzes;
		private readonly IAttemptRepository _attempts;

		public AttemptService(KvizHubDbContext db, IQuizRepository quizzes, IAttemptRepository attempts)
		{
			_db = db; _quizzes = quizzes; _attempts = attempts;
		}

		public async Task<StartAttemptResponseDto> StartAsync(int quizId, int userId)
		{
			var quiz = await _quizzes.GetByIdAsync(quizId, withQuestions: true)
					   ?? throw new ArgumentException("Quiz not found.");

			var attempt = new QuizAttempt
			{
				QuizId = quiz.Id,
				UserId = userId,
				StartedAt = DateTime.UtcNow,
				FinishedAt = DateTime.UtcNow, 
				Score = 0
			};
			await _attempts.AddAsync(attempt);
			await _attempts.SaveAsync();

			return new StartAttemptResponseDto
			{
				AttemptId = attempt.Id,
				TimeLimitSeconds = quiz.TimeLimitSeconds,
				Questions = quiz.Questions.Select(q => new PlayQuestionDto
				{
					Id = q.Id,
					Type = q.Type,
					Text = q.Text,
					Options = q.Options.Select(o => new PlayOptionDto { Id = o.Id, Text = o.Text }).ToList()
				}).ToList()
			};
		}

		public async Task<AttemptResultDto> SubmitAsync(int attemptId, int userId, SubmitAttemptDto dto)
		{
			var attempt = await _attempts.GetByIdAsync(attemptId, withAnswers: true)
						  ?? throw new ArgumentException("Attempt not found.");

			if (attempt.UserId != userId) throw new UnauthorizedAccessException();
			if (attempt.Score > 0 || attempt.Answers.Any())
			{ 
				throw new InvalidOperationException("Attempt already submitted.");
			}

			var quiz = await _db.Quizzes
				.Include(q => q.Questions).ThenInclude(q => q.Options)
				.FirstAsync(q => q.Id == attempt.QuizId);

			var now = DateTime.UtcNow;
			var timeExpired = now > attempt.StartedAt.AddSeconds(quiz.TimeLimitSeconds);

			int correct = 0;

			foreach (var q in quiz.Questions)
			{
				var aDto = dto.Answers.FirstOrDefault(x => x.QuestionId == q.Id);
				if (aDto == null) continue;

				var ans = new AttemptAnswer
				{
					QuizAttemptId = attempt.Id,
					QuestionId = q.Id,
					TextAnswer = aDto.TextAnswer
				};
				await _db.AttemptAnswers.AddAsync(ans);

				var validOptionIds = q.Options.Select(o => o.Id).ToHashSet();
				var chosenIds = (aDto.SelectedOptionIds ?? new List<int>())
								.Where(validOptionIds.Contains)
								.Distinct()
								.ToList();

				foreach (var oid in chosenIds)
				{
					_db.AttemptAnswerOptions.Add(new AttemptAnswerOption
					{
						AttemptAnswer = ans,   
						OptionId = oid
					});
				}

				bool isCorrect = q.Type switch
				{
					"single" or "tf" => CheckSingle(q, new SubmitAnswerDto { SelectedOptionIds = chosenIds }),
					"multiple" => CheckMultiple(q, new SubmitAnswerDto { SelectedOptionIds = chosenIds }),
					"text" => CheckText(q, aDto),
					_ => false
				};

				if (isCorrect) correct++;
			}


			attempt.FinishedAt = now;
			attempt.Score = correct;
			await _attempts.SaveAsync();

			var total = quiz.Questions.Count;
			return new AttemptResultDto
			{
				AttemptId = attempt.Id,
				TotalQuestions = total,
				CorrectCount = correct,
				Percent = total == 0 ? 0 : Math.Round(100.0 * correct / total, 2),
				TimeExpired = timeExpired,
				DurationSeconds = (int)(attempt.FinishedAt - attempt.StartedAt).TotalSeconds
			};
		}

		public async Task<List<object>> GetMyAsync(int userId, int? quizId)
		{
			var list = await _attempts.GetUserAttemptsAsync(userId, quizId);
			return list.Select(a => new
			{
				a.Id,
				a.QuizId,
				a.StartedAt,
				a.FinishedAt,
				a.Score
			} as object).ToList();
		}

		private static bool CheckSingle(Question q, SubmitAnswerDto dto)
		{
			var correctId = q.Options.Where(o => o.IsCorrect).Select(o => o.Id).SingleOrDefault();
			var chosen = dto.SelectedOptionIds?.SingleOrDefault();
			return chosen.HasValue && chosen.Value == correctId;
		}

		private static bool CheckMultiple(Question q, SubmitAnswerDto dto)
		{
			var correct = q.Options.Where(o => o.IsCorrect).Select(o => o.Id).OrderBy(x => x).ToList();
			var chosen = (dto.SelectedOptionIds ?? new()).Distinct().OrderBy(x => x).ToList();
			return correct.SequenceEqual(chosen);
		}

		private static bool CheckText(Question q, SubmitAnswerDto dto)
		{
			static string N(string? s) => (s ?? "").Trim().ToLowerInvariant();
			return N(q.CorrectTextAnswer) == N(dto.TextAnswer);
		}

		public async Task<AttemptDetailsDto> GetDetailsAsync(int attemptId, int userId)
		{
			var attempt = await _db.QuizAttempts
				.Include(a => a.Quiz)
				.Include(a => a.Answers)
					.ThenInclude(aa => aa.SelectedOptions)
				.FirstOrDefaultAsync(a => a.Id == attemptId)
				?? throw new ArgumentException("Attempt not found.");

			if (attempt.UserId != userId)
				throw new UnauthorizedAccessException();

			var quiz = await _db.Quizzes
				.Include(q => q.Questions)
					.ThenInclude(q => q.Options)
				.FirstAsync(q => q.Id == attempt.QuizId);

			var answersByQ = attempt.Answers.ToDictionary(a => a.QuestionId, a => a);

			int correctCount = 0;
			var items = new List<AttemptQuestionDetailDto>();

			foreach (var q in quiz.Questions.OrderBy(x => x.Id))
			{
				answersByQ.TryGetValue(q.Id, out var ans);
				var selectedIds = ans?.SelectedOptions.Select(so => so.OptionId).ToHashSet() ?? new HashSet<int>();

				var optionDtos = q.Options
					.OrderBy(o => o.Id)
					.Select(o => new AttemptOptionDetailDto
					{
						Id = o.Id,
						Text = o.Text,
						IsCorrect = o.IsCorrect,                 
						IsSelected = selectedIds.Contains(o.Id)  
					}).ToList();

				bool isCorrect = q.Type switch
				{
					"single" or "tf" => optionDtos.Any(o => o.IsCorrect && o.IsSelected) &&
										optionDtos.Count(o => o.IsSelected) == 1,
					"multiple" => optionDtos.Where(o => o.IsCorrect).All(o => o.IsSelected) &&
										optionDtos.Where(o => !o.IsCorrect).All(o => !o.IsSelected),
					"text" => string.Equals(
											(q.CorrectTextAnswer ?? "").Trim(),
											(ans?.TextAnswer ?? "").Trim(),
											StringComparison.OrdinalIgnoreCase),
					_ => false
				};

				if (isCorrect) correctCount++;

				items.Add(new AttemptQuestionDetailDto
				{
					QuestionId = q.Id,
					Type = q.Type,
					Text = q.Text,
					Options = optionDtos,
					UserTextAnswer = ans?.TextAnswer,
					CorrectTextAnswer = q.Type == "text" ? q.CorrectTextAnswer : null,
					IsCorrect = isCorrect
				});
			}

			var timeExpired = attempt.FinishedAt > attempt.StartedAt.AddSeconds(quiz.TimeLimitSeconds);
			var duration = (int)(attempt.FinishedAt - attempt.StartedAt).TotalSeconds;

			return new AttemptDetailsDto
			{
				AttemptId = attempt.Id,
				QuizId = quiz.Id,
				QuizTitle = quiz.Title,
				StartedAt = attempt.StartedAt,
				FinishedAt = attempt.FinishedAt,
				DurationSeconds = duration,
				TotalQuestions = quiz.Questions.Count,
				CorrectCount = correctCount,
				TimeExpired = timeExpired,
				Items = items
			};
		}

		public async Task<List<AttemptSummaryDto>> GetMySummariesAsync(int userId, int? quizId)
		{
			var list = await _attempts.GetUserAttemptsWithQuizAsync(userId, quizId);

			return list.Select(a =>
			{
				var total = a.Quiz?.Questions?.Count ?? 0;
				var correct = a.Score; 
				var percent = total > 0
					? (int)Math.Round(100.0 * correct / total)
					: 0;

				var duration = (int)(a.FinishedAt - a.StartedAt).TotalSeconds;
				if (duration < 0) duration = 0;

				return new AttemptSummaryDto
				{
					AttemptId = a.Id,
					QuizId = a.QuizId,
					QuizTitle = a.Quiz?.Title ?? "(quiz)",
					StartedAt = a.StartedAt,
					FinishedAt = a.FinishedAt,
					DurationSeconds = duration,
					TotalQuestions = total,
					CorrectCount = correct,
					Percent = percent
				};
			}).ToList();
		}

		public async Task<List<AttemptAdminSummaryDto>> GetAllSummariesAsync(int? quizId, int? userId, string? q)
		{
			var query = _db.QuizAttempts
				.AsNoTracking()
				.Include(a => a.Quiz)                 
					.ThenInclude(qz => qz.Questions)
				.Include(a => a.User)             
				.AsQueryable();

			if (quizId.HasValue)
				query = query.Where(a => a.QuizId == quizId.Value);

			if (userId.HasValue)
				query = query.Where(a => a.UserId == userId.Value);

			if (!string.IsNullOrWhiteSpace(q))
			{
				var term = q.Trim();
				query = query.Where(a =>
					a.User.Username.Contains(term) ||
					a.Quiz.Title.Contains(term));
			}

			var list = await query
				.OrderByDescending(a => a.StartedAt)
				.Select(a => new
				{
					Attempt = a,
					Total = a.Quiz.Questions.Count
				})
				.ToListAsync();

			var result = new List<AttemptAdminSummaryDto>(list.Count);

			foreach (var x in list)
			{
				var a = x.Attempt;
				var total = x.Total;
				var correct = a.Score;
				var percent = total > 0 ? (int)Math.Round(100.0 * correct / total) : 0;

				var duration = (int)(a.FinishedAt - a.StartedAt).TotalSeconds;
				if (duration < 0) duration = 0;

				result.Add(new AttemptAdminSummaryDto
				{
					AttemptId = a.Id,
					QuizId = a.QuizId,
					QuizTitle = a.Quiz?.Title ?? "(quiz)",
					StartedAt = a.StartedAt,
					FinishedAt = a.FinishedAt,
					DurationSeconds = duration,
					TotalQuestions = total,
					CorrectCount = correct,
					Percent = percent,

					UserId = a.UserId,
					Username = a.User?.Username ?? "(user)"
				});
			}

			return result;
		}

	}
}