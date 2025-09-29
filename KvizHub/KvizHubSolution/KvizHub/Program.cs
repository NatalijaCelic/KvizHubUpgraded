using KvizHub.Data;                       //  DbContext
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using KvizHub.Services.Interfaces;
using KvizHub.Services;
using KvizHub.Repositories.Implementations;
using KvizHub.Repositories.Interfaces;
using KvizHub.Domain;
using Microsoft.OpenApi.Models;
using KvizHub.Services.Live;
using KvizHub.Hubs;


var builder = WebApplication.CreateBuilder(args);

// EF Core (SQL Server), u DI container dodam povezivanje na sql server
builder.Services.AddDbContext<KvizHubDbContext>(options =>
	options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<IQuizRepository, QuizRepository>();
builder.Services.AddScoped<IAttemptRepository, AttemptRepository>();
builder.Services.AddScoped<IDuelRepository, DuelRepository>();



builder.Services.AddAutoMapper(typeof(KvizHub.Mapping.MappingProfile).Assembly);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
	c.SwaggerDoc("v1", new OpenApiInfo { Title = "KvizHub API", Version = "v1" });

	var jwtSecurityScheme = new OpenApiSecurityScheme
	{
		Scheme = "bearer",
		BearerFormat = "JWT",
		Name = "Authorization",
		In = ParameterLocation.Header,
		Type = SecuritySchemeType.Http,
		Description = "Unesi JWT (UI obično sam doda 'Bearer '). Ako ne prođe, nalijepi 'Bearer <token>'.",
		Reference = new OpenApiReference
		{
			Id = "Bearer",
			Type = ReferenceType.SecurityScheme
		}
	};

	c.AddSecurityDefinition("Bearer", jwtSecurityScheme);

	c.AddSecurityRequirement(new OpenApiSecurityRequirement
	{
		{ jwtSecurityScheme, Array.Empty<string>() }
	});
});

//dodavanje SignalR u DI container, za real-time komunikaciju
builder.Services.AddSignalR(o => { o.EnableDetailedErrors = true; });

// CORS – frontend localhost, koja porijekla smiju da zovu API
builder.Services.AddCors(o => o.AddPolicy("frontend", p =>
	p.WithOrigins("http://localhost:3000", "http://localhost:5173")
	 .AllowAnyHeader() //npr. [Authorize]
	 .AllowAnyMethod()// GET, POST, PUT, DELETE...
	 .AllowCredentials() 
));

// JWT API zna da pročita i validira Bearer token iz headera
var jwt = builder.Configuration.GetSection("Jwt");
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
	.AddJwtBearer(opt =>
	{
		opt.TokenValidationParameters = new()
		{
			ValidateIssuer = true,
			ValidateAudience = true,
			ValidateIssuerSigningKey = true,
			ValidateLifetime = true,
			ValidIssuer = jwt["Issuer"],
			ValidAudience = jwt["Audience"],
			IssuerSigningKey = new SymmetricSecurityKey(
				Encoding.UTF8.GetBytes(jwt["Key"]!))
		};

		//za SingnalR ,  specijalno iz query-ja za /hubs/live
		opt.Events = new JwtBearerEvents
		{
			OnMessageReceived = context =>
			{
				var accessToken = context.Request.Query["access_token"];
				var path = context.HttpContext.Request.Path;
				if (!string.IsNullOrEmpty(accessToken) &&
					path.StartsWithSegments("/hubs/live"))
				{
					context.Token = accessToken;
				}
				return Task.CompletedTask;
			}
		};
	});

//dodavanje servisa u DI kontejner
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IQuizService, QuizService>();
builder.Services.AddScoped<IAttemptService, AttemptService>();
builder.Services.AddScoped<ILeaderboardService, LeaderboardService>();
builder.Services.AddScoped<IUserService, UserService>();
//jedna instanca za cijelu aplikaciju (jer cuva stanje sobe koju dijele svi korisnici)
builder.Services.AddSingleton<ILiveGameService, LiveGameService>();
builder.Services.AddScoped<IDuelService, DuelService>();


//pravi stvarni WebApplication objekat (app) koji će imati DI kontejner i konfiguraciju
var app = builder.Build();

//ako admin ne postoji, napravimo ga
using (var scope = app.Services.CreateScope())
{
	var users = scope.ServiceProvider.GetRequiredService<IUserRepository>();

	var adminUsername = builder.Configuration["DefaultAdmin:Username"] ?? "admin";
	var admin = await users.GetByUsernameOrEmailAsync(adminUsername);

	// wwwroot/avatars
	var webRoot = app.Environment.WebRootPath ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot");
	var avatarsDir = Path.Combine(webRoot, "avatars");
	Directory.CreateDirectory(avatarsDir);

	// KOPIRAJ iz lokalnog fajla u wwwroot/avatars
	var sourcePath = @"C:\Users\Natalija\OneDrive\Slike\me.jpg";  
	var destFileName = "admin.jpg";                                
	var destPath = Path.Combine(avatarsDir, destFileName);
	if (File.Exists(sourcePath))
	{
		File.Copy(sourcePath, destPath, overwrite: true);
	}
	var avatarUrl = "/avatars/" + destFileName;

	if (admin is null)
	{
		var u = new User
		{
			Username = adminUsername,
			Email = builder.Configuration["DefaultAdmin:Email"] ?? "admin@kvizhub.local",
			PasswordHash = BCrypt.Net.BCrypt.HashPassword(builder.Configuration["DefaultAdmin:Password"] ?? "Admin12345!"),
			Role = "Admin",
			AvatarUrl = avatarUrl
		};
		await users.AddAsync(u);
		await users.SaveAsync();
	}
	else
	{
		if (string.IsNullOrEmpty(admin.AvatarUrl))
		{
			admin.AvatarUrl = avatarUrl;
			await users.SaveAsync();
		}
	}
}


if (app.Environment.IsDevelopment())
{
	app.UseSwagger();
	app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseStaticFiles();
app.UseRouting();
app.UseCors("frontend");
app.UseAuthentication(); //pročita / validiraj JWT iz zahtjeva
app.UseAuthorization(); //primijeni [Authorize] i role provjere
app.MapControllers();
app.UseWebSockets(); //za SignalR

app.MapHub<LiveHub>("/hubs/live"); //SingalR hub endpoint

//pokrece web server
app.Run();
