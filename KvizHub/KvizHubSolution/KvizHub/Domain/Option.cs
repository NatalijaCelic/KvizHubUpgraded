namespace KvizHub.Domain
{
	public class Option
	{
		public int Id { get; set; }
		public int QuestionId { get; set; }
		public Question Question { get; set; } = default!;
		public string Text { get; set; } = default!;
		public bool IsCorrect { get; set; }
	}
}
