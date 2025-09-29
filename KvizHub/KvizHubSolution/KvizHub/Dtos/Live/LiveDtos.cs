using System;
using System.Collections.Generic;

namespace KvizHub.Dtos.Live
{
	public class LiveRoomCreatedDto
	{
		public string Code { get; set; } = default!;
		public int QuizId { get; set; }

		public LiveRoomCreatedDto() { }
		public LiveRoomCreatedDto(string code, int quizId)
		{
			Code = code;
			QuizId = quizId;
		}
	}

	public class LivePlayerDto
	{
		public int UserId { get; set; }
		public string Username { get; set; } = default!;
		public int Score { get; set; }

		public LivePlayerDto() { }
		public LivePlayerDto(int userId, string username, int score)
		{
			UserId = userId;
			Username = username;
			Score = score;
		}
	}

	public class LiveLeaderboardDto
	{
		public List<LivePlayerDto> Players { get; set; } = new();

		public LiveLeaderboardDto() { }
		public LiveLeaderboardDto(List<LivePlayerDto> players)
		{
			Players = players ?? new List<LivePlayerDto>();
		}
	}

	public class LiveQuestionOptionDto
	{
		public int Id { get; set; }
		public string Text { get; set; } = default!;

		public LiveQuestionOptionDto() { }
		public LiveQuestionOptionDto(int id, string text)
		{
			Id = id;
			Text = text;
		}
	}

	public class LiveQuestionStartedDto
	{
		public int Index { get; set; }
		public int Total { get; set; }
		public int QuestionId { get; set; }
		public string Type { get; set; } = default!;
		public string Text { get; set; } = default!;
		public List<LiveQuestionOptionDto> Options { get; set; } = new();
		public DateTime EndsAtUtc { get; set; }

		public LiveQuestionStartedDto() { }
		public LiveQuestionStartedDto(
			int index, int total,
			int questionId, string type, string text,
			List<LiveQuestionOptionDto> options,
			DateTime endsAtUtc)
		{
			Index = index;
			Total = total;
			QuestionId = questionId;
			Type = type;
			Text = text;
			Options = options ?? new List<LiveQuestionOptionDto>();
			EndsAtUtc = endsAtUtc;
		}
	}

	public class LiveQuestionEndedDto
	{
		public int Index { get; set; }
		public LiveLeaderboardDto Leaderboard { get; set; } = new();

		public LiveQuestionEndedDto() { }
		public LiveQuestionEndedDto(int index, LiveLeaderboardDto leaderboard)
		{
			Index = index;
			Leaderboard = leaderboard ?? new LiveLeaderboardDto();
		}
	}

	public class LiveQuizEndedDto
	{
		public LiveLeaderboardDto Leaderboard { get; set; } = new();

		public LiveQuizEndedDto() { }
		public LiveQuizEndedDto(LiveLeaderboardDto leaderboard)
		{
			Leaderboard = leaderboard ?? new LiveLeaderboardDto();
		}
	}

	public class LiveRoomSummaryDto
	{
		public string Code { get; set; } = default!;
		public int QuizId { get; set; }
		public string HostName { get; set; } = default!;
		public int PlayerCount { get; set; }
		public string State { get; set; } = default!;
		public int SecondsPerQuestion { get; set; }

		public LiveRoomSummaryDto() { }
		public LiveRoomSummaryDto(
			string code,
			int quizId,
			string hostName,
			int playerCount,
			string state,
			int secondsPerQuestion)
		{
			Code = code;
			QuizId = quizId;
			HostName = hostName;
			PlayerCount = playerCount;
			State = state;
			SecondsPerQuestion = secondsPerQuestion;
		}
	}
}
