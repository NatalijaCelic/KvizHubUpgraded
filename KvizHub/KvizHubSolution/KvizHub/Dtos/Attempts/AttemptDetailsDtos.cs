namespace KvizHub.Dtos.Attempts
{
	public class AttemptDetailsDto
	{
		public int AttemptId { get; set; }
		public int QuizId { get; set; }
		public string QuizTitle { get; set; } = default!;
		public DateTime StartedAt { get; set; }
		public DateTime FinishedAt { get; set; }
		public int DurationSeconds { get; set; }
		public int TotalQuestions { get; set; }
		public int CorrectCount { get; set; }
		public bool TimeExpired { get; set; }
		public List<AttemptQuestionDetailDto> Items { get; set; } = new();
	}

	public class AttemptQuestionDetailDto
	{
		public int QuestionId { get; set; }
		public string Type { get; set; } = default!;
		public string Text { get; set; } = default!;
		public List<AttemptOptionDetailDto> Options { get; set; } = new(); // single/multiple/tf
		public string? UserTextAnswer { get; set; }                         
		public string? CorrectTextAnswer { get; set; }                 
		public bool IsCorrect { get; set; }
	}

	public class AttemptOptionDetailDto
	{
		public int Id { get; set; }
		public string Text { get; set; } = default!;
		public bool IsCorrect { get; set; }
		public bool IsSelected { get; set; }
	}

	public class AttemptSummaryDto
	{
		public int AttemptId { get; set; }
		public int QuizId { get; set; }
		public string QuizTitle { get; set; } = default!;
		public DateTime StartedAt { get; set; }
		public DateTime FinishedAt { get; set; }
		public int DurationSeconds { get; set; }
		public int TotalQuestions { get; set; }
		public int CorrectCount { get; set; }  
		public int Percent { get; set; }       
	}

	public class AttemptAdminSummaryDto : AttemptSummaryDto
	{
		public int UserId { get; set; }
		public string Username { get; set; } = default!;
	}
}
