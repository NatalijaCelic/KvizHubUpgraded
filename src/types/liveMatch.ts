export type MyDuelSummary = {
  matchId: number;
  quizId: number;
  quizTitle: string;
  startedAt: string;
  score: number;
  isWinner: boolean;
  opponents: string;
};

export type LiveOpponentDto = { userId: number; username: string; score: number; };

export type LiveMatchDetailsDto = {
  matchId: number;
  quizId: number;
  quizTitle: string;
  playedAt: string;
  durationSeconds: number;
  questionCount: number;
  winnerUserId?: number | null;
  players: LiveOpponentDto[];
};
