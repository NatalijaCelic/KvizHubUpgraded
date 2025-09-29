namespace KvizHub.Dtos.Quiz
{
	public class QuizCreateDto
	{
		public string Title { get; set; } = default!;
		public string? Description { get; set; }
		public string Category { get; set; } = "General";
		public string Difficulty { get; set; } = "medium"; // easy|medium|hard
		public int TimeLimitSeconds { get; set; }

		public List<QuestionCreateDto> Questions { get; set; } = new();
	}
}
