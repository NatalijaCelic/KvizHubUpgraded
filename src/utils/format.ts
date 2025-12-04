export function safePercent(correct?: number, total?: number) {
  if (!total || total <= 0 || correct == null) return 0;
  return Math.round((correct * 100) / total);
}

export function formatDuration(seconds?: number) {
  const s = Number.isFinite(seconds) ? (seconds as number) : 0;
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

export function formatDate(dtIso: string) {
  const d = new Date(dtIso);
  return isNaN(d.getTime()) ? "" : d.toLocaleString();
}
