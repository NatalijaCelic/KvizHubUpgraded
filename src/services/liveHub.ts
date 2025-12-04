import * as signalR from "@microsoft/signalr";
import {
  LiveRoomSummaryDto,
  LiveSubmitPayload,
} from "../types/liveRoom";

const API = process.env.REACT_APP_API_URL ?? "";

export class LiveClient {
  private conn: signalR.HubConnection;

  constructor(getToken: () => string | null) {
    this.conn = new signalR.HubConnectionBuilder()
      .withUrl(`${API}/hubs/live`, {
        accessTokenFactory: () => getToken() ?? "",
        transport: signalR.HttpTransportType.WebSockets
      })
      .withAutomaticReconnect()
      .build();
  }

  on(ev: string, cb: (...args: any[]) => void) { this.conn.on(ev, cb); }
  off(ev: string, cb?: (...args: any[]) => void) { this.conn.off(ev, cb as any); }

  async start() {
    if (this.conn.state === signalR.HubConnectionState.Disconnected) {
      await this.conn.start();
    }
  }
  async stop() { await this.conn.stop(); }

  async createRoom(quizId: number, secondsPerQuestion = 20) {
    return await this.conn.invoke<string>("CreateRoom", quizId, secondsPerQuestion);
  }

  async join(code: string) {
    await this.conn.invoke("Join", code);
  }

  async submitAnswer(code: string, payload: LiveSubmitPayload) {
    await this.conn.invoke("SubmitAnswer", code, payload);
  }

  async listRooms(quizId?: number) {
    return await this.conn.invoke<LiveRoomSummaryDto[]>("ListRooms", quizId ?? null);
  }
}
