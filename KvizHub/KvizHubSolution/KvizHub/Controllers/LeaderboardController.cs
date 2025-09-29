using KvizHub.Dtos.Leaderboard;
using KvizHub.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using System.IdentityModel.Tokens.Jwt;


namespace KvizHub.Controllers
{
	[Route("api/[controller]")]
	[ApiController]
	public class LeaderboardController : ControllerBase
	{
		private readonly ILeaderboardService _svc;
		public LeaderboardController(ILeaderboardService svc) => _svc = svc;

		[HttpGet]
		public async Task<ActionResult<LeaderboardResponseDto>> Get([FromQuery] int quizId, [FromQuery] string? period)
		{
			int? me = null;
			if (User?.Identity?.IsAuthenticated == true)
			{
				var id =
					User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value ??
					User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
				if (int.TryParse(id, out var uid))
					me = uid;
			}

			var res = await _svc.GetAsync(quizId, period, me);
			return Ok(res);
		}

		[Authorize]
		[HttpGet("my-rank")]
		public async Task<ActionResult<LeaderboardEntryDto>> MyRank([FromQuery] int quizId, [FromQuery] string? period)
		{
			var id =
				User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value ??
				User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

			if (!int.TryParse(id, out var meUserId))
				return Unauthorized();

			var res = await _svc.GetMyRankAsync(quizId, period, meUserId);
			return res is null ? NotFound() : Ok(res);
		}
	}
}
