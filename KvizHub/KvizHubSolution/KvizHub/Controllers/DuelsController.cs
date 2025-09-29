// DuelsController.cs
using System.Security.Claims;
using KvizHub.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace KvizHub.Controllers
{
	[ApiController]
	[Route("api/[controller]")]
	[Authorize]
	public class DuelsController : ControllerBase
	{
		private readonly IDuelService _duelService;
		public DuelsController(IDuelService duelService) => _duelService = duelService;

		private bool TryGetUserId(out int userId)
		{
			userId = 0;

			var idStr =
				User?.FindFirst("sub")?.Value ??
				User?.FindFirst(ClaimTypes.NameIdentifier)?.Value ??
				User?.FindFirst("http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier")?.Value;

			return int.TryParse(idStr, out userId);
		}

		[HttpGet("my")]
		public async Task<IActionResult> GetMy([FromQuery] int? quizId)
		{
			if (!TryGetUserId(out var userId))
				return Unauthorized("Missing/invalid user id claim.");

			var list = await _duelService.GetMyAsync(userId, quizId);
			return Ok(list);
		}

		[HttpGet("{id:int}")]
		public async Task<IActionResult> GetDetails(int id)
		{
			if (!TryGetUserId(out var userId))
				return Unauthorized("Missing/invalid user id claim.");

			var dto = await _duelService.GetDetailsAsync(id, userId);
			return Ok(dto);
		}
	}
}
