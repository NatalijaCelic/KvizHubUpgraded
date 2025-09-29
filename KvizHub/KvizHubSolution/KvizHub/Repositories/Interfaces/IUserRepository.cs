using KvizHub.Domain;

namespace KvizHub.Repositories.Interfaces
{
	public interface IUserRepository
	{
		Task<User?> GetByIdAsync(int id);
		Task<User?> GetByUsernameAsync(string username);
		Task<User?> GetByUsernameOrEmailAsync(string uore);
		Task<bool> UsernameExistsAsync(string username);
		Task<bool> EmailExistsAsync(string email);
		Task AddAsync(User user);
		Task SaveAsync();
	}
}
