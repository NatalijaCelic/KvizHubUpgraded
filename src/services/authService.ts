import http from "./http";
import { AuthResponse, LoginDto } from "../types/auth";
import type { RegisterRequest } from "../types/auth";

const TOKEN_KEY = "kvizhub_token";

export async function login(dto: LoginDto): Promise<string> {
  const { data } = await http.post<AuthResponse>("/api/Auth/login", dto);
  localStorage.setItem(TOKEN_KEY, data.token);
  return data.token;
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY);
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export async function register(data: RegisterRequest) {
  const fd = new FormData();
  // imena polja = C# svojstva u RegisterDto
  fd.append("Username", data.username);
  fd.append("Email", data.email);
  fd.append("Password", data.password);
  if (data.avatar) fd.append("Avatar", data.avatar);

  // koristi isti http kao i za login
  return http.post("/api/Auth/register", fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
}
