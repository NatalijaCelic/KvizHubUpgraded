export type QuizListDto = {
  id: number;
  title: string;
  category: string;
  difficulty: "easy" | "medium" | "hard";
  questionCount: number;
  timeLimitSeconds: number;
};

export type OptionDto = {
  text: string;
  isCorrect: boolean;
};

export type QuestionDto = {
  type: "single" | "multiple" | "tf" | "text";
  text: string;
  options: OptionDto[];               
  correctTextAnswer?: string | null; 
};

export type QuizCreateDto = {
  title: string;
  description?: string | null;
  category: string;
  difficulty: "easy" | "medium" | "hard";
  timeLimitSeconds: number;
  questions: QuestionDto[];
};

export type QuizUpdateDto = {
  title: string;
  description?: string | null;
  category: string;
  difficulty: "easy" | "medium" | "hard";
  timeLimitSeconds: number;
};


export type QuizDetailsDto = { id: number } & QuizCreateDto;

export type OptionAdminDto = {
  id: number;
  text: string;
  isCorrect: boolean;
};

export type QuestionAdminDto = {
  id: number;
  type: "single" | "multiple" | "tf" | "text";
  text: string;
  options: OptionAdminDto[];          
  correctTextAnswer?: string | null;  
};

export type QuizAdminDetailsDto = {
  id: number;
  title: string;
  description?: string | null;
  category: string;
  difficulty: "easy" | "medium" | "hard";
  timeLimitSeconds: number;
  questions: QuestionAdminDto[];
};


