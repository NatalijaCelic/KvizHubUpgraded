using KvizHub.Dtos.Quiz;
using KvizHub.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace KvizHub.Controllers
{
	[Route("api/[controller]")]
	[ApiController]
	public class QuizzesController : ControllerBase
	{
		private readonly IQuizService _svc;
		public QuizzesController(IQuizService svc) => _svc = svc;

		[HttpGet]
		public async Task<ActionResult<IEnumerable<QuizListDto>>> Get(
			[FromQuery] string? category, [FromQuery] string? difficulty, [FromQuery(Name = "q")] string? q)
		{
			var list = await _svc.GetListAsync(category, difficulty, q);
			return Ok(list);
		}

		[Authorize(Roles = "Admin")]
		[HttpPost]
		public async Task<IActionResult> Create([FromBody] QuizCreateDto dto)
		{
			var r = await _svc.CreateAsync(dto);
			if (!r.ok) return BadRequest(new { error = r.error });

			return Created($"/api/quizzes/{r.id}", new { id = r.id });
		}

		[HttpOptions("{id:int}")]
		public IActionResult OptionsForQuiz()
		{
			Response.Headers.Append("Access-Control-Allow-Origin", "http://localhost:3000");
			Response.Headers.Append("Access-Control-Allow-Headers", "authorization, content-type");
			Response.Headers.Append("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
			Response.Headers.Append("Access-Control-Allow-Credentials", "true");
			return Ok();
		}


		[HttpGet("{id:int}")]
		public async Task<ActionResult<QuizDetailsDto>> GetById(int id)
		{
			var dto = await _svc.GetDetailsAsync(id);
			if (dto is null) return NotFound();
			return Ok(dto);
		}


		[Authorize(Roles = "Admin")]
		[HttpPut("{id:int}")]
		public async Task<IActionResult> Update(int id, [FromBody] QuizUpdateDto dto)
		{
			var r = await _svc.UpdateMetaAsync(id, dto);
			if (r.notFound) return NotFound();
			if (!r.ok) return BadRequest(new { error = r.error });
			return NoContent();
		}

		[Authorize(Roles = "Admin")]
		[HttpPut("{quizId:int}/questions/{questionId:int}")]
		public async Task<IActionResult> UpdateQuestion(
			int quizId,
			int questionId,
			[FromBody] QuestionCreateDto dto,
			[FromQuery] bool resetAttempts = false)
		{
			var r = await _svc.UpdateQuestionAsync(quizId, questionId, dto, resetAttempts);
			if (!r.ok) return BadRequest(new { error = r.error });
			return NoContent();
		}

		[Authorize(Roles = "Admin")]
		[HttpPost("{quizId:int}/questions")]
		public async Task<IActionResult> CreateQuestion(
		int quizId,
		[FromBody] QuestionCreateDto dto,
		[FromQuery] bool resetAttempts = false)
		{
			var r = await _svc.CreateQuestionAsync(quizId, dto, resetAttempts);
			if (!r.ok) return BadRequest(new { error = r.error });
			return Created($"/api/Quizzes/{quizId}/questions/{r.id}", new { id = r.id });
		}

		[Authorize(Roles = "Admin")]
		[HttpDelete("{id:int}")]
		public async Task<IActionResult> Delete(int id)
		{
			var r = await _svc.DeleteAsync(id);
			if (r.notFound) return NotFound();
			if (!r.ok) return BadRequest(new { error = r.error });
			return NoContent();
		}

		[Authorize(Roles = "Admin")]
		[HttpGet("categories")]
		public async Task<ActionResult<IEnumerable<string>>> GetCategories()
		{
			var cats = await _svc.GetCategoriesAsync();
			return Ok(cats);
		}


	}
}
