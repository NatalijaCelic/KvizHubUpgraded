namespace KvizHub.Domain
{
	public class Question
	{
		public int Id { get; set; }
		public int QuizId { get; set; }
		public Quiz Quiz { get; set; } = default!;
		public string Type { get; set; } = "single"; // single|multiple|tf|text
		public string Text { get; set; } = default!;
		public ICollection<Option> Options { get; set; } = new List<Option>(); // za single/multiple/tf
		public string? CorrectTextAnswer { get; set; } // za text
	}
}
