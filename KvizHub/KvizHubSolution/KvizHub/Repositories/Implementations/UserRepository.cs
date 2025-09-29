using KvizHub.Data;
using KvizHub.Domain;
using KvizHub.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace KvizHub.Repositories.Implementations
{
	public class UserRepository: IUserRepository
	{
		private readonly KvizHubDbContext _db;
		public UserRepository(KvizHubDbContext db) => _db = db;

		public Task<User?> GetByIdAsync(int id) =>
			_db.Users.FirstOrDefaultAsync(x => x.Id == id);

		public Task<User?> GetByUsernameAsync(string username) =>
			_db.Users.FirstOrDefaultAsync(x => x.Username == username);

		public Task<User?> GetByUsernameOrEmailAsync(string uore) =>
			_db.Users.FirstOrDefaultAsync(x => x.Username == uore || x.Email == uore);

		public Task<bool> UsernameExistsAsync(string username) =>
			_db.Users.AnyAsync(x => x.Username == username);

		public Task<bool> EmailExistsAsync(string email) =>
			_db.Users.AnyAsync(x => x.Email == email);

		public async Task AddAsync(User user) => await _db.Users.AddAsync(user);

		public Task SaveAsync() => _db.SaveChangesAsync();
	}
}
