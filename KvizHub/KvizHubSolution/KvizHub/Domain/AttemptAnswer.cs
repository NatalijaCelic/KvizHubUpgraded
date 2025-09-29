namespace KvizHub.Domain
{
	public class AttemptAnswer
	{
		public int Id { get; set; }
		public int QuizAttemptId { get; set; }
		public QuizAttempt QuizAttempt { get; set; } = default!;
		public int QuestionId { get; set; }
		public string? TextAnswer { get; set; }
		public ICollection<AttemptAnswerOption> SelectedOptions { get; set; } = new List<AttemptAnswerOption>();
	}
}
