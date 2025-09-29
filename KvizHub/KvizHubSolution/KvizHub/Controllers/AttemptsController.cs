using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using KvizHub.Dtos.Attempts;
using KvizHub.Services;
using KvizHub.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace KvizHub.Controllers
{
	[Authorize]
	[Route("api/[controller]")]
	[ApiController]
	public class AttemptsController : ControllerBase
	{
		private readonly IAttemptService _svc;
		public AttemptsController(IAttemptService svc) => _svc = svc;

		[HttpPost("start")]
		public async Task<ActionResult<StartAttemptResponseDto>> Start([FromBody] StartAttemptRequestDto dto)
		{
			var userId = GetUserId();
			var res = await _svc.StartAsync(dto.QuizId, userId);
			return Ok(res);
		}

		[HttpPost("{id:int}/submit")]
		public async Task<ActionResult<AttemptResultDto>> Submit(int id, [FromBody] SubmitAttemptDto dto)
		{
			var userId = GetUserId();
			var res = await _svc.SubmitAsync(id, userId, dto);
			return Ok(res);
		}

		[HttpGet("my")]
		public async Task<ActionResult<IEnumerable<AttemptSummaryDto>>> My([FromQuery] int? quizId)
		{
			var userId = GetUserId();
			var res = await _svc.GetMySummariesAsync(userId, quizId);
			return Ok(res);
		}



		[HttpGet("{id:int}/details")]
		public async Task<ActionResult<AttemptDetailsDto>> Details(int id)
		{
			var userId = GetUserId(); 
			var res = await _svc.GetDetailsAsync(id, userId);
			return Ok(res);
		}

		//helper method for finding user id based on token
		private int GetUserId()
		{
			var id =
				User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value ??
				User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

			if (string.IsNullOrWhiteSpace(id))
				throw new UnauthorizedAccessException("Missing user id claim.");

			return int.Parse(id);
		}

		[Authorize(Roles = "Admin")]
		[HttpGet] 
		public async Task<ActionResult<IEnumerable<AttemptAdminSummaryDto>>> GetAll(
			[FromQuery] int? quizId,
			[FromQuery] int? userId,
			[FromQuery] string? q)
				{
					var data = await _svc.GetAllSummariesAsync(quizId, userId, q);
					return Ok(data);
		}

	}
}
