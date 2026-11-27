const rtf = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });
const dateTime = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

/** "há 5 minutos", "ontem", "12/12 14:30". */
export function timeAgo(date: Date, now = new Date()): string {
  const seconds = Math.round((date.getTime() - now.getTime()) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return "agora";
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), "hour");
  if (abs < 86400 * 3) return rtf.format(Math.round(seconds / 86400), "day");
  return dateTime.format(date);
}

export function formatDateTime(date: Date): string {
  return dateTime.format(date);
}
