namespace KvizHub.Domain
{
	public class AttemptAnswerOption
	{
		public int AttemptAnswerId { get; set; }
		public AttemptAnswer AttemptAnswer { get; set; } = default!;
		public int OptionId { get; set; }
		public Option Option { get; set; } = default!;
	}
}
