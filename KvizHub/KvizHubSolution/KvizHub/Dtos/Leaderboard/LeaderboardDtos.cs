namespace KvizHub.Dtos.Leaderboard
{
	public class LeaderboardEntryDto
	{
		public int Rank { get; set; }
		public int UserId { get; set; }
		public string Username { get; set; } = default!;
		public int Score { get; set; }
		public int DurationSeconds { get; set; }
		public DateTime FinishedAt { get; set; }
	}

	public class LeaderboardResponseDto
	{
		public int QuizId { get; set; }
		public string Period { get; set; } = "all"; // weekly | monthly | all
		public List<LeaderboardEntryDto> Entries { get; set; } = new();
		public LeaderboardEntryDto? Me { get; set; } 
	}
}
