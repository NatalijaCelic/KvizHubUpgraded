// Data/KvizHubDbContext.cs
using Microsoft.EntityFrameworkCore;
using KvizHub.Domain;

namespace KvizHub.Data
{
	public class KvizHubDbContext : DbContext
	{
		//most između C# objekata i baze podataka, EF core iz ovoga generise migracije
		public KvizHubDbContext(DbContextOptions<KvizHubDbContext> options) : base(options) { }

		//svaka klasa dobija svoju kabelu
		public DbSet<User> Users => Set<User>();
		public DbSet<Quiz> Quizzes => Set<Quiz>();
		public DbSet<Question> Questions => Set<Question>();
		public DbSet<Option> Options => Set<Option>();
		public DbSet<QuizAttempt> QuizAttempts => Set<QuizAttempt>();
		public DbSet<AttemptAnswer> AttemptAnswers => Set<AttemptAnswer>();
		public DbSet<AttemptAnswerOption> AttemptAnswerOptions => Set<AttemptAnswerOption>();
		public DbSet<DuelMatch> DuelMatches => Set<DuelMatch>();
		public DbSet<DuelMatchPlayer> DuelMatchPlayers => Set<DuelMatchPlayer>();

		//izgled tabela i relacije
		protected override void OnModelCreating(ModelBuilder b)
		{
			b.Entity<User>().HasIndex(x => x.Username).IsUnique();
			b.Entity<User>().HasIndex(x => x.Email).IsUnique();

			//jedan kviz ima vise pitanja, svako pitanje ima QuizId
			b.Entity<Question>()
				.HasOne(q => q.Quiz).WithMany(x => x.Questions).HasForeignKey(q => q.QuizId);

			//jedno pitanje ima vise opcija, svaka opcija ima QuestioId
			b.Entity<Option>()
				.HasOne(o => o.Question).WithMany(q => q.Options).HasForeignKey(o => o.QuestionId);

			//jedan user ima vise Attempts
			b.Entity<QuizAttempt>()
				.HasOne(a => a.User).WithMany(u => u.Attempts).HasForeignKey(a => a.UserId);

			//svaki Attempt je vezan za jedan kviz
			b.Entity<QuizAttempt>()
				.HasOne(a => a.Quiz).WithMany().HasForeignKey(a => a.QuizId);

			//jedan odgovor može imati više opcija (kod multiple), a jedna opcija može biti dio mnogo odgovora
			b.Entity<AttemptAnswerOption>().HasKey(x => new { x.AttemptAnswerId, x.OptionId });

			//sprjecava kaskadno brisanje
			b.Entity<AttemptAnswerOption>()
				.HasOne(x => x.AttemptAnswer)
				.WithMany(a => a.SelectedOptions)
				.HasForeignKey(x => x.AttemptAnswerId)
				.OnDelete(DeleteBehavior.NoAction);   

			b.Entity<AttemptAnswerOption>()
				.HasOne(x => x.Option)
				.WithMany()
				.HasForeignKey(x => x.OptionId)
				.OnDelete(DeleteBehavior.NoAction);  

			b.Entity<DuelMatch>(e =>
			{
				e.Property(x => x.RoomCode).IsRequired().HasMaxLength(16);

				e.HasMany(x => x.Players)
				 .WithOne(p => p.DuelMatch)
				 .HasForeignKey(p => p.DuelMatchId)
				 .OnDelete(DeleteBehavior.Cascade);

				e.HasIndex(x => x.QuizId);
				e.HasIndex(x => x.StartedAt);
			});

			b.Entity<DuelMatchPlayer>(e =>
			{
				e.Property(x => x.Username).IsRequired().HasMaxLength(128);
				e.HasIndex(x => x.UserId);
			});
		}
	}
}
