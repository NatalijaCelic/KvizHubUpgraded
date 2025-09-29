using KvizHub.Dtos.Live;
using KvizHub.Hubs;
using Microsoft.AspNetCore.SignalR;

namespace KvizHub.Services.Live
{
	public enum LiveRoomState { Lobby, Countdown, InProgress, Finished }

	public class LiveOption
	{
		public int Id;
		public string Text = "";
		public bool IsCorrect;
	}

	public class LiveQuestion
	{
		public int Id;
		public string Type = "";                 // single | multiple | tf | text
		public string Text = "";
		public List<LiveOption> Options = new(); // za "text": []
		public string? CorrectTextAnswer;        // samo za "text"
	}

	public class LivePlayer
	{
		public int UserId;
		public string Username = "";
		public string ConnectionId = "";
		public int Score;
		public Dictionary<int, DateTime> AnsweredAt = new();
		public HashSet<int> CorrectAnsweredQIds = new();
		public int? AttemptId { get; set; }
	}

	public class LiveRoom
	{
		public string Code = "";
		public int QuizId;
		public int HostUserId;
		public string HostName = "";
		public int SecondsPerQuestion = 20;

		public LiveRoomState State = LiveRoomState.Lobby;
		public List<LiveQuestion> Questions = new();
		public int CurrentIndex = -1;
		public DateTime? EndsAtUtc;
		public DateTime? StartedAtUtc { get; set; }


		public Dictionary<int, LivePlayer> Players = new(); // key = userId
		public HashSet<int> AwardedQuestionIds = new();     // “prvi tačan” već dodijeljen za Q?
		public object Gate { get; } = new();

		public HashSet<int> SubmittedThisQuestion { get; } = new();

		public CancellationTokenSource? CurrentQuestionCts { get; set; }
	}

	public record LeaderboardPlayerDto(int UserId, string Username, int Score);
	public record LeaderboardDto(List<LeaderboardPlayerDto> Players);

	public interface ILiveGameService
	{
		(string code, LiveRoom room) CreateRoom(int quizId, int hostUserId, string hostName, int secondsPerQuestion);
		LiveRoom Get(string code);
		bool Remove(string code);

		Task RunGameAsync(string code); 

		Task PersistAnswerAsync(string code, int userId, int questionId, List<int>? selectedOptionIds, string? textAnswer);
		Task EnsureAttemptsCreatedAsync(string code);
		Task FinalizeAttemptsAsync(string code);

		List<LiveRoomSummaryDto> ListOpenRooms(int? quizId = null);
	}
}
