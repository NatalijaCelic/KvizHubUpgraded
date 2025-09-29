namespace KvizHub.Dtos.Quiz
{
	public class QuestionDetailsDto
	{
		public int Id { get; set; }
		public string Type { get; set; } = default!;
		public string Text { get; set; } = default!;
		public string? CorrectTextAnswer { get; set; }
		public List<OptionDetailsDto> Options { get; set; } = new();
	}
}
