namespace KvizHub.Dtos.Duels
{
	public class LiveOpponentDto
	{
		public int UserId { get; set; }
		public string Username { get; set; } = default!;
		public int Score { get; set; }
	}

	public class LiveMatchDetailsDto
	{
		public int MatchId { get; set; }
		public int QuizId { get; set; }
		public string QuizTitle { get; set; } = default!;
		public DateTime PlayedAt { get; set; }
		public int DurationSeconds { get; set; }
		public int QuestionCount { get; set; }
		public int? WinnerUserId { get; set; }
		public List<LiveOpponentDto> Players { get; set; } = new();
	}
}
