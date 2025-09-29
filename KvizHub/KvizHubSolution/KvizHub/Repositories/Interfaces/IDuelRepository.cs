using KvizHub.Domain;

namespace KvizHub.Repositories.Interfaces
{
	public interface IDuelRepository
	{
		Task AddAsync(DuelMatch match);
		Task SaveAsync();
		Task<List<DuelMatch>> GetUserDuelsAsync(int userId);
		Task<DuelMatch?> GetByIdAsync(int id);

	}
}
