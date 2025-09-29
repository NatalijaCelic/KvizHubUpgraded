using KvizHub.Dtos.Auth;
using KvizHub.Services.Interfaces;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace KvizHub.Controllers
{
	[Route("api/[controller]")]
	[ApiController]
	public class AuthController : ControllerBase
	{
		private readonly IAuthService _auth;
		public AuthController(IAuthService auth) => _auth = auth;

		[HttpPost("register")]
		[RequestSizeLimit(10_000_000)] 
		public async Task<IActionResult> Register([FromForm] RegisterDto dto)
		{
			var r = await _auth.RegisterAsync(dto);
			if (!r.ok) return BadRequest(new { error = r.error });

			return StatusCode(StatusCodes.Status201Created);
		}

		[HttpPost("login")]
		public async Task<IActionResult> Login([FromBody] LoginDto dto)
		{
			var r = await _auth.LoginAsync(dto);
			return r.ok ? Ok(new { token = r.token }) : Unauthorized(new { error = r.error });
		}
	}
}
