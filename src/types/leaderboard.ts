export type LeaderboardEntryDto = {
  rank: number;
  userId: number;
  username: string;
  score: number;            
  durationSeconds: number; 
  finishedAt: string;      
};

export type LeaderboardResponseDto = {
  quizId: number;
  period: "weekly" | "monthly" | "all";
  entries: LeaderboardEntryDto[];
  me?: LeaderboardEntryDto | null;
};
