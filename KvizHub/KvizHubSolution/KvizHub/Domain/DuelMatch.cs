namespace KvizHub.Domain
{
	public class DuelMatch
	{
		public int Id { get; set; }
		public string RoomCode { get; set; } = default!;
		public int QuizId { get; set; }
		public DateTime StartedAt { get; set; }
		public DateTime FinishedAt { get; set; }

		public ICollection<DuelMatchPlayer> Players { get; set; } = new List<DuelMatchPlayer>();
	}

	public class DuelMatchPlayer
	{
		public int Id { get; set; }

		public int DuelMatchId { get; set; }
		public DuelMatch DuelMatch { get; set; } = default!;

		public int UserId { get; set; }
		public string Username { get; set; } = default!; 

		public int Score { get; set; }
		public bool IsWinner { get; set; }
	}
}
