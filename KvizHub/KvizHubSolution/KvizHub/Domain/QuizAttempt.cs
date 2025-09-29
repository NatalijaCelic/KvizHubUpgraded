namespace KvizHub.Domain
{
	public class QuizAttempt
	{
		public int Id { get; set; }
		public int QuizId { get; set; }
		public Quiz Quiz { get; set; } = default!;
		public int UserId { get; set; }
		public User User { get; set; } = default!;
		public DateTime StartedAt { get; set; }
		public DateTime FinishedAt { get; set; }
		public int Score { get; set; }
		public ICollection<AttemptAnswer> Answers { get; set; } = new List<AttemptAnswer>();
	}
}
