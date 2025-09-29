namespace KvizHub.Dtos.Quiz
{
		public class QuizListDto
		{
			public int Id { get; set; }
			public string Title { get; set; } = default!;
			public string Category { get; set; } = default!;
			public string Difficulty { get; set; } = default!;
			public int QuestionCount { get; set; }
			public int TimeLimitSeconds { get; set; }
		}
}
