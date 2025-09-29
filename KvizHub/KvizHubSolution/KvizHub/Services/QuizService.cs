using AutoMapper;
using KvizHub.Data;
using KvizHub.Domain;
using KvizHub.Dtos.Quiz;
using KvizHub.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

public class QuizService : IQuizService
{
	private readonly KvizHubDbContext _db;
	private readonly IQuizRepository _repo;
	private readonly IMapper _mapper;

	public QuizService(KvizHubDbContext db, IQuizRepository repo, IMapper mapper)
	{
		_db = db;
		_repo = repo;
		_mapper = mapper;
	}

	#region Get Quizzes
	public async Task<List<QuizListDto>> GetListAsync(string? category, string? difficulty, string? q)
	{
		var data = await _repo.GetListAsync(category, difficulty, q);
		return _mapper.Map<List<QuizListDto>>(data);
	}
	#endregion

	#region QuizDetails
	public async Task<QuizDetailsDto?> GetDetailsAsync(int id)
	{
		var quiz = await _db.Quizzes
			.AsNoTracking()
			.Include(q => q.Questions)
				.ThenInclude(q => q.Options)
			.FirstOrDefaultAsync(q => q.Id == id);

		if (quiz == null) return null;

		var dto = new QuizDetailsDto
		{
			Id = quiz.Id,
			Title = quiz.Title,
			Description = quiz.Description,
			Category = quiz.Category,
			Difficulty = quiz.Difficulty,
			TimeLimitSeconds = quiz.TimeLimitSeconds,
			Questions = quiz.Questions
				.OrderBy(q => q.Id)
				.Select(q => new QuestionDetailsDto
				{
					Id = q.Id,
					Type = q.Type,
					Text = q.Text,
					CorrectTextAnswer = q.CorrectTextAnswer,
					Options = q.Options
						.OrderBy(o => o.Id)
						.Select(o => new OptionDetailsDto
						{
							Id = o.Id,
							Text = o.Text,
							IsCorrect = o.IsCorrect
						})
						.ToList()
				})
				.ToList()
		};

		return dto;
	}
	#endregion

	#region Create Quiz
	public async Task<(bool ok, int id, string? error)> CreateAsync(QuizCreateDto dto)
	{
		if (string.IsNullOrWhiteSpace(dto.Title))
			return (false, 0, "Title is required.");
		if (dto.TimeLimitSeconds <= 0)
			return (false, 0, "TimeLimitSeconds must be > 0.");
		if (dto.Questions is null || dto.Questions.Count == 0)
			return (false, 0, "At least one question is required.");

		// Validacija pitanja po tipu
		foreach (var q in dto.Questions)
		{
			var type = q.Type.ToLowerInvariant();

			if (type is "single" or "multiple" or "tf")
			{
				if (q.Options == null || q.Options.Count == 0)
					return (false, 0, $"Question '{q.Text}' must have options.");

				if (type == "single" && q.Options.Count(o => o.IsCorrect) != 1)
					return (false, 0, $"Single question '{q.Text}' must have exactly one correct option.");

				if (type == "multiple" && q.Options.Count(o => o.IsCorrect) < 2)
					return (false, 0, $"Multiple question '{q.Text}' must have at least two correct options.");

				if (type == "tf")
				{
					if (q.Options.Count != 2)
						return (false, 0, $"True/False question '{q.Text}' must have exactly two options.");
					if (q.Options.Count(o => o.IsCorrect) != 1)
						return (false, 0, $"True/False question '{q.Text}' must have exactly one correct option.");
				}
				if (!string.IsNullOrWhiteSpace(q.CorrectTextAnswer))
					return (false, 0, $"Question '{q.Text}' should not include CorrectTextAnswer for non-text type.");
			}
			else if (type == "text")
			{
				if (string.IsNullOrWhiteSpace(q.CorrectTextAnswer))
					return (false, 0, $"Text question '{q.Text}' must include CorrectTextAnswer.");
				if (q.Options is { Count: > 0 })
					return (false, 0, $"Text question '{q.Text}' must not have options.");
			}
			else
			{
				return (false, 0, $"Unknown question type '{q.Type}'.");
			}
		}

		var quiz = new Quiz
		{
			Title = dto.Title.Trim(),
			Description = dto.Description,
			Category = dto.Category,
			Difficulty = dto.Difficulty,
			TimeLimitSeconds = dto.TimeLimitSeconds,
			Questions = dto.Questions.Select(q => new Question
			{
				Type = q.Type.ToLowerInvariant(),
				Text = q.Text,
				CorrectTextAnswer = q.Type.Equals("text", StringComparison.OrdinalIgnoreCase)
					? q.CorrectTextAnswer?.Trim()
					: null,
				Options = q.Options?.Select(o => new Option
				{
					Text = o.Text,
					IsCorrect = o.IsCorrect
				}).ToList() ?? new List<Option>()
			}).ToList()
		};

		await _repo.AddAsync(quiz);
		await _repo.SaveAsync();
		return (true, quiz.Id, null);
	}
	#endregion

	#region Update Quiz

	public async Task<(bool ok, bool notFound, string? error)> UpdateMetaAsync(int id, QuizUpdateDto dto)
	{
		var quiz = await _repo.GetByIdAsync(id); 
		if (quiz is null) return (false, true, null);

		if (dto.Title is not null)
		{
			if (string.IsNullOrWhiteSpace(dto.Title))
				return (false, false, "Title cannot be empty.");
			quiz.Title = dto.Title.Trim();
		}

		if (dto.Description is null)
		{
			// quiz.Description = null;
		}
		else if (!string.IsNullOrWhiteSpace(dto.Description))
		{
			quiz.Description = dto.Description.Trim();
		}
		else
		{
			//quiz.Description = null)
		}

		if (dto.Category is not null)
		{
			if (string.IsNullOrWhiteSpace(dto.Category))
				return (false, false, "Category cannot be empty.");
			quiz.Category = dto.Category.Trim();
		}

		if (dto.Difficulty is not null)
		{
			var diff = dto.Difficulty.Trim().ToLowerInvariant();
			if (diff is not ("easy" or "medium" or "hard"))
				return (false, false, "Difficulty must be one of: easy|medium|hard.");
			quiz.Difficulty = diff;
		}

		if (dto.TimeLimitSeconds.HasValue)
		{
			if (dto.TimeLimitSeconds.Value <= 0)
				return (false, false, "TimeLimitSeconds must be > 0.");
			quiz.TimeLimitSeconds = dto.TimeLimitSeconds.Value;
		}

		await _repo.SaveAsync();
		return (true, false, null);
	}

	#endregion

	#region Create Question
	public async Task<(bool ok, int id, string? error)> CreateQuestionAsync(
		int quizId, QuestionCreateDto dto, bool resetAttempts)
	{
		// validacija unosa
		var v = ValidateQuestionForCreateOrFullReplace(dto);
		if (!v.ok) return (false, 0, v.error);

		// ne može se dodavati ako postoje pokušaji, osim ako tražimo reset
		var quiz = await _db.Quizzes
			.Include(q => q.Questions)
			.FirstOrDefaultAsync(q => q.Id == quizId);

		if (quiz is null) return (false, 0, "Quiz not found.");

		var hasAnyAttempts = await _db.QuizAttempts.AnyAsync(a => a.QuizId == quizId);
		if (hasAnyAttempts && !resetAttempts)
			return (false, 0, "Cannot add a question because attempts exist. Enable resetAttempts.");

		if (hasAnyAttempts && resetAttempts)
			await ResetAttemptsAsync(quizId);

		// kreiraj pitanje
		var q = new Question
		{
			QuizId = quizId,
			Type = dto.Type.Trim().ToLowerInvariant(),
			Text = dto.Text.Trim(),
			CorrectTextAnswer = dto.Type.Equals("text", StringComparison.OrdinalIgnoreCase)
				? dto.CorrectTextAnswer?.Trim()
				: null,
			Options = (dto.Type.Equals("text", StringComparison.OrdinalIgnoreCase)
				? new List<Option>()
				: dto.Options.Select(o => new Option
				{
					Text = o.Text.Trim(),
					IsCorrect = o.IsCorrect
				}).ToList())
		};

		_db.Questions.Add(q);
		await _db.SaveChangesAsync();

		return (true, q.Id, null);
	}
	#endregion


	#region Validate Question Helper
	private static (bool ok, string? error) ValidateQuestionForCreateOrFullReplace(QuestionCreateDto q)
	{
		var type = q.Type?.Trim().ToLowerInvariant();
		if (string.IsNullOrWhiteSpace(type)) return (false, "Question type is required.");
		if (string.IsNullOrWhiteSpace(q.Text)) return (false, "Question text is required.");

		if (type is "single" or "multiple" or "tf")
		{
			if (q.Options is null || q.Options.Count == 0)
				return (false, $"Question '{q.Text}' must have options.");

			if (type == "single" && q.Options.Count(o => o.IsCorrect) != 1)
				return (false, $"Single question '{q.Text}' must have exactly one correct option.");

			if (type == "multiple" && q.Options.Count(o => o.IsCorrect) < 2)
				return (false, $"Multiple question '{q.Text}' must have at least two correct options.");

			if (type == "tf")
			{
				if (q.Options.Count != 2)
					return (false, $"True/False question '{q.Text}' must have exactly two options.");
				if (q.Options.Count(o => o.IsCorrect) != 1)
					return (false, $"True/False question '{q.Text}' must have exactly one correct option.");
			}

			if (!string.IsNullOrWhiteSpace(q.CorrectTextAnswer))
				return (false, $"Question '{q.Text}' should not include CorrectTextAnswer for non-text type.");
		}
		else if (type == "text")
		{
			if (string.IsNullOrWhiteSpace(q.CorrectTextAnswer))
				return (false, $"Text question '{q.Text}' must include CorrectTextAnswer.");
			if (q.Options is { Count: > 0 })
				return (false, $"Text question '{q.Text}' must not have options.");
		}
		else
		{
			return (false, $"Unknown question type '{q.Type}'.");
		}

		return (true, null);
	}
	#endregion

	#region Update Question
	public async Task<(bool ok, string? error)> UpdateQuestionAsync(
		int quizId, int questionId, QuestionCreateDto dto, bool resetAttempts)
	{
		var q = await _repo.GetQuestionAsync(questionId, withOptions: true);
		if (q is null || q.QuizId != quizId)
			return (false, "Question not found for this quiz.");

		var inputType = dto.Type?.Trim().ToLowerInvariant();
		if (string.IsNullOrWhiteSpace(inputType))
			return (false, "Question type is required.");

		var hasAnswers = await _repo.QuestionHasAnswersAsync(questionId);

		if (resetAttempts && hasAnswers)
		{
			await ResetAttemptsAsync(quizId);
			hasAnswers = false;

			q = await _repo.GetQuestionAsync(questionId, withOptions: true)
				?? throw new InvalidOperationException("Question disappeared after reset.");
		}

		if (hasAnswers)
		{
			if (!string.Equals(q.Type, inputType, StringComparison.OrdinalIgnoreCase))
				return (false, "Cannot change question type because attempts exist.");

			if (q.Type == "text")
			{
				if (!string.Equals(dto.CorrectTextAnswer?.Trim(), q.CorrectTextAnswer, StringComparison.Ordinal))
					return (false, "Cannot change correct answer of a text question because attempts exist.");

				if (!string.IsNullOrWhiteSpace(dto.Text))
					q.Text = dto.Text.Trim();

				await _repo.SaveAsync();
				return (true, null);
			}
			else
			{
				if (dto.Options is null || dto.Options.Count != q.Options.Count)
					return (false, "Cannot add or remove options because attempts exist.");

				var sameCorrect = dto.Options
					.Zip(q.Options.OrderBy(o => o.Id), (n, o) => n.IsCorrect == o.IsCorrect)
					.All(x => x);

				if (!sameCorrect)
					return (false, "Cannot change which options are correct because attempts exist.");

				if (!string.IsNullOrWhiteSpace(dto.Text))
					q.Text = dto.Text.Trim();

				int i = 0;
				foreach (var opt in q.Options.OrderBy(o => o.Id))
				{
					var incoming = dto.Options[i++];
					if (!string.IsNullOrWhiteSpace(incoming.Text))
						opt.Text = incoming.Text.Trim();
				}

				await _repo.SaveAsync();
				return (true, null);
			}
		}
		else
		{
			var v = ValidateQuestionForCreateOrFullReplace(dto);
			if (!v.ok) return (false, v.error);

			q.Type = inputType!;
			q.Text = dto.Text.Trim();
			q.CorrectTextAnswer = (q.Type == "text")
				? dto.CorrectTextAnswer?.Trim()
				: null;

			q.Options.Clear();
			if (q.Type != "text")
			{
				foreach (var o in dto.Options!)
				{
					q.Options.Add(new Option
					{
						Text = o.Text.Trim(),
						IsCorrect = o.IsCorrect
					});
				}
			}

			await _repo.SaveAsync();
			return (true, null);
		}
	}

	#endregion


	#region Helper for Update (Reset Attempts)
	public async Task<int> ResetAttemptsAsync(int quizId)
	{
		using var tx = await _db.Database.BeginTransactionAsync();

		var attemptIds = await _db.QuizAttempts
			.Where(a => a.QuizId == quizId)
			.Select(a => a.Id)
			.ToListAsync();

		if (attemptIds.Count == 0)
		{
			await tx.CommitAsync();
			return 0;
		}

		var answerIds = await _db.AttemptAnswers
			.Where(x => attemptIds.Contains(x.QuizAttemptId))
			.Select(x => x.Id)
			.ToListAsync();

		if (answerIds.Count > 0)
			await _db.AttemptAnswerOptions
				.Where(x => answerIds.Contains(x.AttemptAnswerId))
				.ExecuteDeleteAsync();

		if (answerIds.Count > 0)
			await _db.AttemptAnswers
				.Where(x => answerIds.Contains(x.Id))
				.ExecuteDeleteAsync();

		await _db.QuizAttempts
			.Where(a => attemptIds.Contains(a.Id))
			.ExecuteDeleteAsync();

		await tx.CommitAsync();
		return attemptIds.Count;
	}
	#endregion


	#region Delete Attempts for Quizz
	private async Task DeleteAttemptsForQuizAsync(int quizId)
	{
		var attemptIds = await _db.QuizAttempts
			.Where(a => a.QuizId == quizId)
			.Select(a => a.Id)
			.ToListAsync();

		if (attemptIds.Count == 0) return;

		var answerIds = await _db.AttemptAnswers
			.Where(x => attemptIds.Contains(x.QuizAttemptId))
			.Select(x => x.Id)
			.ToListAsync();

		if (answerIds.Count > 0)
		{
			await _db.AttemptAnswerOptions
				.Where(x => answerIds.Contains(x.AttemptAnswerId))
				.ExecuteDeleteAsync();

			await _db.AttemptAnswers
				.Where(x => answerIds.Contains(x.Id))
				.ExecuteDeleteAsync();
		}

		await _db.QuizAttempts
			.Where(a => attemptIds.Contains(a.Id))
			.ExecuteDeleteAsync();
	}
	#endregion


	#region Delete 
	public async Task<(bool ok, bool notFound, string? error)> DeleteAsync(int quizId)
	{
		var exists = await _db.Quizzes.AsNoTracking().AnyAsync(q => q.Id == quizId);
		if (!exists) return (false, true, null);

		using var tx = await _db.Database.BeginTransactionAsync();

		await DeleteAttemptsForQuizAsync(quizId);

		var qIds = await _db.Questions
			.Where(q => q.QuizId == quizId)
			.Select(q => q.Id)
			.ToListAsync();

		if (qIds.Count > 0)
		{
			await _db.Options
				.Where(o => qIds.Contains(o.QuestionId))
				.ExecuteDeleteAsync();

			await _db.Questions
				.Where(q => qIds.Contains(q.Id))
				.ExecuteDeleteAsync();
		}

		await _db.Quizzes
			.Where(q => q.Id == quizId)
			.ExecuteDeleteAsync();

		await tx.CommitAsync();
		return (true, false, null);
	}
	#endregion

	#region Get Categories
	public async Task<List<string>> GetCategoriesAsync()
	{
		return await _repo.GetDistinctCategoriesAsync();
	}
	#endregion
}
