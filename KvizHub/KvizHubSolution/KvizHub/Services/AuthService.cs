using System.IdentityModel.Tokens.Jwt;
using System.Net.Mail;
using System.Security.Claims;
using System.Text;
using BCrypt.Net;
using KvizHub.Data;
using KvizHub.Domain;
using KvizHub.Dtos.Auth;
using KvizHub.Repositories.Interfaces;
using KvizHub.Services.Interfaces;
using Microsoft.IdentityModel.Tokens;

namespace KvizHub.Services
{
	public class AuthService : IAuthService
	{
		private readonly IUserRepository _users;
		private readonly KvizHubDbContext _db;
		private readonly IWebHostEnvironment _env;
		private readonly IConfiguration _config;          

		public AuthService(
			IUserRepository users,
			KvizHubDbContext db,
			IWebHostEnvironment env,
			IConfiguration config)                          
		{
			_users = users;
			_db = db;
			_env = env;
			_config = config;                              
		}

		#region Register User
		public async Task<(bool ok, string? error)> RegisterAsync(RegisterDto dto)
		{
			// --- osnovne validacije ---
			if (string.IsNullOrWhiteSpace(dto.Username) || dto.Username.Length < 3)
				return (false, "Username must be at least 3 characters.");

			if (string.IsNullOrWhiteSpace(dto.Password) || dto.Password.Length < 8)
				return (false, "Password must be at least 8 characters.");

			if (!IsValidEmail(dto.Email))
				return (false, "Invalid email address.");

			if (await _users.UsernameExistsAsync(dto.Username))
				return (false, "Username is already taken.");

			if (await _users.EmailExistsAsync(dto.Email))
				return (false, "Email is already in use.");

			// --- avatar upload ---
			string? avatarUrl = null;
			if (dto.Avatar is not null && dto.Avatar.Length > 0)
			{
				// wwwroot/avatars
				var webRoot = _env.WebRootPath ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot");
				var avatarsDir = Path.Combine(webRoot, "avatars");
				Directory.CreateDirectory(avatarsDir);

				var ext = Path.GetExtension(dto.Avatar.FileName);
				var fileName = $"{Guid.NewGuid():N}{ext}";
				var fullPath = Path.Combine(avatarsDir, fileName);

				using (var stream = new FileStream(fullPath, FileMode.Create))
				{
					await dto.Avatar.CopyToAsync(stream);
				}

				// public URL
				avatarUrl = $"/avatars/{fileName}";
			}

			// --- hash lozinke ---
			var hash = BCrypt.Net.BCrypt.HashPassword(dto.Password);

			var user = new User
			{
				Username = dto.Username.Trim(),
				Email = dto.Email.Trim(),
				PasswordHash = hash,
				AvatarUrl = avatarUrl,
				Role = "User"
			};

			await _users.AddAsync(user);
			await _users.SaveAsync();

			return (true, null);
		}

		private static bool IsValidEmail(string email)
		{
			try { var _ = new MailAddress(email); return true; }
			catch { return false; }
		}
		#endregion


		#region Login User
		public async Task<(bool ok, string? token, string? error)> LoginAsync(LoginDto dto)
		{
			if (string.IsNullOrWhiteSpace(dto.UsernameOrEmail) || string.IsNullOrWhiteSpace(dto.Password))
				return (false, null, "Missing credentials.");

			var user = await _users.GetByUsernameOrEmailAsync(dto.UsernameOrEmail);
			if (user is null) return (false, null, "User not found.");

			if (!BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
				return (false, null, "Invalid password.");

			// --- JWT ---
			var issuer = _config["Jwt:Issuer"];
			var audience = _config["Jwt:Audience"];
			var key = _config["Jwt:Key"]!;
			var minutes = double.TryParse(_config["Jwt:ExpiresMinutes"], out var m) ? m : 120;

			var claims = new List<Claim>
			{
				new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
				new(JwtRegisteredClaimNames.UniqueName, user.Username),
				new(ClaimTypes.Role, user.Role)
			};

			var creds = new SigningCredentials(
				new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)),
				SecurityAlgorithms.HmacSha256);

			var token = new JwtSecurityToken(
				issuer: issuer,
				audience: audience,
				claims: claims,
				expires: DateTime.UtcNow.AddMinutes(minutes),
				signingCredentials: creds);

			var jwt = new JwtSecurityTokenHandler().WriteToken(token);
			return (true, jwt, null);
		}
		#endregion
	}
}
