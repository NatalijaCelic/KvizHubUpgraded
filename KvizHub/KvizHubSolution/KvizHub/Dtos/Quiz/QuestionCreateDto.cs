namespace KvizHub.Dtos.Quiz
{
	public class QuestionCreateDto
	{
		public string Type { get; set; } = "single"; // single|multiple|tf|text
		public string Text { get; set; } = default!;

		public string? CorrectTextAnswer { get; set; }

		// za single/multiple/tf:
		public List<OptionCreateDto> Options { get; set; } = new();
	}
}
