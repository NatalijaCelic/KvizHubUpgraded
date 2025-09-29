namespace KvizHub.Dtos.Duels
{
	public class MyDuelSummaryDto
	{
		public int MatchId { get; set; }
		public int QuizId { get; set; }
		public string QuizTitle { get; set; } = default!;
		public DateTime StartedAt { get; set; }
		public int Score { get; set; }
		public bool IsWinner { get; set; }
		public string Opponents { get; set; } = ""; 
	}
}
