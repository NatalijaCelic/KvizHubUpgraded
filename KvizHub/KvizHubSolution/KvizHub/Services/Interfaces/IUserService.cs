using KvizHub.Dtos.Users;

namespace KvizHub.Services.Interfaces
{
	public interface IUserService
	{
		Task<MeDto?> GetMeAsync(int userId);
	}
}
