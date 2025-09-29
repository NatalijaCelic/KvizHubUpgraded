namespace KvizHub.Dtos.Quiz
{
	public class OptionCreateDto
	{
		public string Text { get; set; } = default!;
		public bool IsCorrect { get; set; }
	}
}
