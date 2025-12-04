// Stanja sobe (moraju se poklapati sa backend ToString(): Lobby|Countdown|InProgress|Finished)
export type LiveRoomState = "Lobby" | "Countdown" | "InProgress" | "Finished";

// Kratak pregled sobe (za listanje dostupnih soba)
export type LiveRoomSummaryDto = {
  code: string;
  quizId: number;
  hostName: string;
  playerCount: number;
  state: LiveRoomState;
  secondsPerQuestion: number;
};

// Igrači i leaderboard
export type LivePlayerDto = {
  userId: number;
  username: string;
  score: number;
};

export type LiveLeaderboardDto = {
  players: LivePlayerDto[];
};

// Event: soba kreirana
export type LiveRoomCreatedDto = {
  code: string;
  quizId: number;
};

// Pitanja i odgovori za live runde
export type LiveQuestionOptionDto = { id: number; text: string };

export type LiveQuestionStartedDto = {
  index: number;
  total: number;
  questionId: number;
  type: "single" | "multiple" | "tf" | "text";
  text: string;
  options: LiveQuestionOptionDto[];   
  endsAtUtc: string;                  
};

// Payload za SubmitAnswer
export type LiveSubmitPayload = {
  questionId: number;
  selectedOptionIds?: number[];
  textAnswer?: string;
};
