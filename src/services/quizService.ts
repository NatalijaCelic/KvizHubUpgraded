import http from "./http";
import { QuizListDto, QuizCreateDto, QuizUpdateDto, QuizDetailsDto, QuizAdminDetailsDto, QuestionDto  } from "../types/quiz";
import { StartAttemptRequest, StartAttemptResponseDto } from "../types/attempt";

export type QuizQuery = {
  category?: string;
  difficulty?: string; // easy|medium|hard
  q?: string;          // keyword
};

export async function getQuizzes(query: QuizQuery = {}) {
  const { data } = await http.get<QuizListDto[]>("/api/Quizzes", { params: query });
  return data;
}

export async function startAttempt(quizId: number) {
  const payload: StartAttemptRequest = { quizId };
  const { data } = await http.post<StartAttemptResponseDto>("/api/Attempts/start", payload);
  return data;
}


export async function createQuiz(dto: QuizCreateDto) {
  // backend vraća 201 Created + { id }
  const { data } = await http.post<{ id: number }>("/api/Quizzes", dto);
  return data;
}

export async function getQuizDetails(id: number) {
  const { data } = await http.get<QuizDetailsDto>(`/api/Quizzes/${id}`);
  return data;
}

export async function updateQuiz(id: number, payload: QuizUpdateDto) {
  await http.put(`/api/Quizzes/${id}`, payload);
}

export async function deleteQuiz(id: number) {
  await http.delete(`/api/Quizzes/${id}`);
}

export async function getQuizAdminDetails(id: number) {
  const { data } = await http.get<QuizAdminDetailsDto>(`/api/Quizzes/${id}`);
  return data;
}

export async function updateQuestion(
  quizId: number,
  questionId: number,
  dto: QuestionDto,
  resetAttempts: boolean
) {
  await http.put(
    `/api/Quizzes/${quizId}/questions/${questionId}`,
    dto,
    { params: { resetAttempts } }
  );
}

export async function createQuestion(
  quizId: number,
  dto: QuestionDto,
  resetAttempts: boolean
) {
  const { data } = await http.post<{ id: number }>(
    `/api/Quizzes/${quizId}/questions`,
    dto,
    { params: { resetAttempts } }
  );
  return data; 
}

export async function getCategories() {
  const { data } = await http.get<string[]>("/api/Quizzes/categories");
  return data;
}