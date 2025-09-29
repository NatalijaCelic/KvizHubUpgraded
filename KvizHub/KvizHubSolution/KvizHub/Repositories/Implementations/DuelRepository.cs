using KvizHub.Data;
using KvizHub.Domain;
using KvizHub.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace KvizHub.Repositories.Implementations
{
	public class DuelRepository : IDuelRepository
	{
		private readonly KvizHubDbContext _db;
		public DuelRepository(KvizHubDbContext db) => _db = db;

		public async Task AddAsync(DuelMatch match) => await _db.DuelMatches.AddAsync(match);

		public Task SaveAsync() => _db.SaveChangesAsync();

		public Task<List<DuelMatch>> GetUserDuelsAsync(int userId)
		{
			return _db.DuelMatches
				.AsNoTracking()
				.Include(m => m.Players)
				.Include(m => m.Players)
				.Where(m => m.Players.Any(p => p.UserId == userId))
				.OrderByDescending(m => m.StartedAt)
				.ToListAsync();
		}
		public Task<DuelMatch?> GetByIdAsync(int id)
		{
			return _db.DuelMatches
				.AsNoTracking()
				.Include(m => m.Players)
				.FirstOrDefaultAsync(m => m.Id == id);
		}
	}
}
