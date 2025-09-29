namespace KvizHub.Dtos.Quiz
{
	public class OptionDetailsDto
	{
		public int Id { get; set; }
		public string Text { get; set; } = default!;
		public bool IsCorrect { get; set; }
	}
}
