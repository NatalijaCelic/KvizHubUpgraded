namespace KvizHub.Dtos.Attempts
{
	public class StartAttemptRequestDto
	{
		public int QuizId { get; set; }
	}

	public class StartAttemptResponseDto
	{
		public int AttemptId { get; set; }
		public int TimeLimitSeconds { get; set; }
		public List<PlayQuestionDto> Questions { get; set; } = new();
	}

	public class PlayQuestionDto
	{
		public int Id { get; set; }
		public string Type { get; set; } = default!;
		public string Text { get; set; } = default!;
		public List<PlayOptionDto> Options { get; set; } = new();
	}

	public class PlayOptionDto
	{
		public int Id { get; set; }
		public string Text { get; set; } = default!;
	}
}
