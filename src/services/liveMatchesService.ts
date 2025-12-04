import http from "./http";
import type { LiveMatchDetailsDto, MyDuelSummary } from "../types/liveMatch";

export async function getMyDuels(quizId?: number) {
  const { data } = await http.get<MyDuelSummary[]>("/api/Duels/my", {
    params: { quizId },
  });
  return data;
}

export async function getDuelDetails(matchId: number) {
  const { data } = await http.get<LiveMatchDetailsDto>(`/api/Duels/${matchId}`);
  return data;
}
