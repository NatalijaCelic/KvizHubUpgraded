namespace KvizHub.Dtos.Quiz
{
	public class QuizDetailsDto
	{
		public int Id { get; set; }
		public string Title { get; set; } = default!;
		public string? Description { get; set; }
		public string Category { get; set; } = default!;
		public string Difficulty { get; set; } = default!; // "easy"|"medium"|"hard"
		public int TimeLimitSeconds { get; set; }
		public List<QuestionDetailsDto> Questions { get; set; } = new();
	}
}
