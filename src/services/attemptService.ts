import http from "./http";
import type { SubmitAttemptDto, AttemptResultDto, AttemptDetailsDto, MyAttemptItem, AdminAttemptItem } from "../types/attempt";

export async function submitAttempt(attemptId: number, dto: SubmitAttemptDto) {
  const { data } = await http.post<AttemptResultDto>(`/api/Attempts/${attemptId}/submit`, dto);
  return data;
}

export async function getAttemptDetails(attemptId: number) {
  const { data } = await http.get<AttemptDetailsDto>(`/api/Attempts/${attemptId}/details`);
  return data;
}

export async function getAttemptDetailsAdmin(attemptId: number) {
  const { data } = await http.get<AttemptDetailsDto>(`/api/Attempts/${attemptId}/details/admin`);
  return data;
}

export async function getMyAttempts(quizId?: number) {
  const { data } = await http.get<MyAttemptItem[]>("/api/Attempts/my", { params: { quizId } });
  return data;
}

export async function getAllAttempts(params: { quizId?: number; userId?: number; q?: string } = {}) {
  const { data } = await http.get<AdminAttemptItem[]>("/api/Attempts", { params });
  return data;
}