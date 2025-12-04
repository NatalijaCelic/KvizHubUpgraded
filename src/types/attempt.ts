export type StartAttemptRequest = { quizId: number };

export type PlayOptionDto = { id: number; text: string };

export type PlayQuestionDto = {
  id: number;
  type: "single" | "multiple" | "tf" | "text";
  text: string;
  options: PlayOptionDto[];
};

export type StartAttemptResponseDto = {
  attemptId: number;
  timeLimitSeconds: number;
  questions: PlayQuestionDto[];
};

// Submit
export type SubmitAnswerDto = {
  questionId: number;
  selectedOptionIds?: number[];
  textAnswer?: string;
};

export type SubmitAttemptDto = {
  answers: SubmitAnswerDto[];
};

// Result
export type AttemptResultDto = {
  attemptId: number;
  totalQuestions: number;
  correctCount: number;
  percent: number;
  timeExpired: boolean;
  durationSeconds: number;
};

// --- DETAILS VIEW ---

export type AttemptDetailsOption = {
  id: number;
  text: string;
  isCorrect: boolean;
  isSelected: boolean;
};

export type AttemptDetailsItem = {
  questionId: number;
  type: "single" | "multiple" | "tf" | "text";
  text: string;
  options: AttemptDetailsOption[];
  userTextAnswer?: string | null;
  correctTextAnswer?: string | null;
  isCorrect: boolean;
};

export type AttemptDetailsDto = {
  attemptId: number;
  quizId: number;
  quizTitle: string;
  startedAt: string;       
  finishedAt: string;      
  durationSeconds: number;
  totalQuestions: number;
  correctCount: number;
  percent?: number;         
  timeExpired: boolean;
  items: AttemptDetailsItem[];
};

export type MyAttemptItem = {
  attemptId: number;
  quizId: number;
  quizTitle: string;
  startedAt: string;        
  finishedAt: string;
  durationSeconds: number;
  totalQuestions: number;
  correctCount: number;
  percent: number;          
};

export type AdminAttemptItem = {
  attemptId: number;
  quizId: number;
  quizTitle: string;
  startedAt: string;        
  finishedAt: string;
  durationSeconds: number;
  totalQuestions: number;
  correctCount: number;
  percent: number;          
  userId: number;
  username: string;
};