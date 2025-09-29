namespace KvizHub.Dtos.Attempts
{
	public class SubmitAttemptDto
	{
		public List<SubmitAnswerDto> Answers { get; set; } = new();
	}

	public class SubmitAnswerDto
	{
		public int QuestionId { get; set; }
		public List<int>? SelectedOptionIds { get; set; } // single/multiple/tf
		public string? TextAnswer { get; set; }        
	}

	public class AttemptResultDto
	{
		public int AttemptId { get; set; }
		public int TotalQuestions { get; set; }
		public int CorrectCount { get; set; }
		public double Percent { get; set; }
		public bool TimeExpired { get; set; }
		public int DurationSeconds { get; set; }
	}
}
