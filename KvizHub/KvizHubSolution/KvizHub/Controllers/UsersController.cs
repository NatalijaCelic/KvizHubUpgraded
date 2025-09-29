using KvizHub.Dtos.Users;
using KvizHub.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace KvizHub.Controllers
{
	[Route("api/[controller]")]
	[ApiController]
	public class UsersController : ControllerBase
	{
		private readonly IUserService _svc;

		public UsersController(IUserService svc) => _svc = svc;

		[Authorize]
		[HttpGet("me")]
		public async Task<ActionResult<MeDto>> Me()
		{
			var idStr = User.FindFirstValue(ClaimTypes.NameIdentifier)
					  ?? User.FindFirstValue(JwtRegisteredClaimNames.Sub);

			if (!int.TryParse(idStr, out var userId))
				return Unauthorized();

			var dto = await _svc.GetMeAsync(userId);
			if (dto is null) return NotFound();

			return Ok(dto);
		}
	}
}
