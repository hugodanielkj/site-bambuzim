/**
 * Prazo para pagar o Pix. Pedidos "aguardando pagamento" que passam do prazo expiram
 * (viram "cancelado" com motivo "expirado"), para não poluir o painel da V nem deixar
 * peças "presas" em pedidos que a cliente desistiu.
 *
 * Pedidos em que a cliente tocou em "Já paguei" NÃO expiram: aí a V precisa conferir.
 */

/**
 * Opções oferecidas no painel (minutos). O padrão é curto (5 min) porque o pedido
 * RESERVA as peças com estoque contado: um prazo longo seguraria a peça de quem desistiu.
 */
export const PAYMENT_WINDOW_OPTIONS = [5, 10, 15, 30, 60, 1440] as const;
export const DEFAULT_PAYMENT_WINDOW_MINUTES = 5;
export const MAX_PAYMENT_WINDOW_MINUTES = 72 * 60;

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const TIME_ZONE = "America/Sao_Paulo";

export function computeDueAt(from: Date, minutes: number): Date {
  return new Date(from.getTime() + minutes * MINUTE);
}

/** "5 minutos", "1 hora", "24 horas". */
export function formatWindow(minutes: number): string {
  if (minutes < 60) return `${minutes} minutos`;
  const hours = minutes / 60;
  return hours === 1 ? "1 hora" : `${hours} horas`;
}

/** Contagem regressiva "m:ss" (ou "h:mm:ss" acima de 1 hora). */
export function formatCountdown(msLeft: number): string {
  const total = Math.max(0, Math.ceil(msLeft / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

export function isPastDue(dueAt: Date, now = new Date()): boolean {
  return dueAt.getTime() <= now.getTime();
}

const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, dateStyle: "short" });
const time = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
});
const weekdayDate = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TIME_ZONE,
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
});

/** "hoje às 14:30", "amanhã às 09:00", "sex., 05/12 às 10:00" (horário de Brasília). */
export function formatDeadline(dueAt: Date, now = new Date()): string {
  const today = dayKey.format(now);
  const tomorrow = dayKey.format(new Date(now.getTime() + 24 * HOUR));
  const day = dayKey.format(dueAt);
  const at = `às ${time.format(dueAt)}`;
  if (day === today) return `hoje ${at}`;
  if (day === tomorrow) return `amanhã ${at}`;
  return `${weekdayDate.format(dueAt)} ${at}`;
}

/** Tempo restante curto para o painel: "3h", "45 min", "expirado". */
export function formatRemaining(dueAt: Date, now = new Date()): string {
  const ms = dueAt.getTime() - now.getTime();
  if (ms <= 0) return "expirado";
  const minutes = Math.ceil(ms / 60_000);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return hours < 48 ? `${hours}h` : `${Math.floor(hours / 24)} dias`;
}
