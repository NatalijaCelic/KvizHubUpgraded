import http from "./http";
import { MeDto } from "../types/user";

export async function getMe(): Promise<MeDto> {
  const { data } = await http.get<MeDto>("/api/Users/me"); 
  return data;
}
