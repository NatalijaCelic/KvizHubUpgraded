import http from "./http";
import type { LeaderboardResponseDto, LeaderboardEntryDto } from "../types/leaderboard";

export async function getLeaderboard(quizId: number, period?: "weekly"|"monthly"|"all") {
  const { data } = await http.get<LeaderboardResponseDto>("/api/Leaderboard", {
    params: { quizId, period }
  });
  return data;
}

export async function getMyRank(quizId: number, period?: "weekly"|"monthly"|"all") {
  const { data } = await http.get<LeaderboardEntryDto>("/api/Leaderboard/my-rank", {
    params: { quizId, period }
  });
  return data;
}
