namespace KvizHub.Domain
{
	public class Quiz
	{
		public int Id { get; set; }
		public string Title { get; set; } = default!;
		public string? Description { get; set; }
		public string Category { get; set; } = "General";
		public string Difficulty { get; set; } = "medium"; // easy|medium|hard
		public int TimeLimitSeconds { get; set; }
		public ICollection<Question> Questions { get; set; } = new List<Question>();
	}
}
