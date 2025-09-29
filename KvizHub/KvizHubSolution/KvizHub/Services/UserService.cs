using KvizHub.Dtos.Users;
using KvizHub.Repositories.Interfaces;
using AutoMapper;
using KvizHub.Services.Interfaces;

namespace KvizHub.Services
{
	public class UserService : IUserService
	{
		private readonly IUserRepository _users;
		private readonly IMapper _mapper;

		public UserService(IUserRepository users, IMapper mapper)
		{
			_users = users;
			_mapper = mapper;
		}

		public async Task<MeDto?> GetMeAsync(int userId)
		{
			var u = await _users.GetByIdAsync(userId);
			if (u is null) return null;

			return _mapper.Map<MeDto>(u);

		}
	}
}
