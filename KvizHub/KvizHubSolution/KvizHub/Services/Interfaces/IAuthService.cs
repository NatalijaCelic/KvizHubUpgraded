using KvizHub.Dtos.Auth;

namespace KvizHub.Services.Interfaces
{
	public interface IAuthService
	{
		Task<(bool ok, string? error)> RegisterAsync(RegisterDto dto);
		Task<(bool ok, string? token, string? error)> LoginAsync(LoginDto dto);
	}
}
