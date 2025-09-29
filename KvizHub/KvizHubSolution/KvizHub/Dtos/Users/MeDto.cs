namespace KvizHub.Dtos.Users
{
	public class MeDto
	{
		public int Id { get; set; }
		public string Username { get; set; } = default!;
		public string Email { get; set; } = default!;
		public string Role { get; set; } = default!;
		public string? AvatarUrl { get; set; }
	}
}
