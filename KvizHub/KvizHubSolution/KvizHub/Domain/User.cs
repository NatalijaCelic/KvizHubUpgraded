namespace KvizHub.Domain
{
	public class User
	{
		public int Id { get; set; }
		public string Username { get; set; } = default!;
		public string Email { get; set; } = default!;
		public string PasswordHash { get; set; } = default!;
		public string? AvatarUrl { get; set; }
		public string Role { get; set; } = "User"; // "Admin" ili "User"
		public ICollection<QuizAttempt> Attempts { get; set; } = new List<QuizAttempt>();
	}
}
