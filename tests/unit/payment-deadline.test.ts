import { describe, expect, it } from "vitest";
import {
  computeDueAt,
  formatCountdown,
  formatWindow,
  formatDeadline,
  formatRemaining,
  isPastDue,
} from "@/domain/payment-deadline";

// 02/12/2026 10:00 em Brasília (UTC-3)
const now = new Date("2026-12-02T13:00:00Z");

describe("prazo do Pix", () => {
  it("calcula o vencimento e sabe quando passou", () => {
    const due = computeDueAt(now, 24 * 60);
    expect(due.toISOString()).toBe("2026-12-03T13:00:00.000Z");
    expect(isPastDue(due, now)).toBe(false);
    expect(isPastDue(due, new Date("2026-12-03T13:00:00Z"))).toBe(true);
  });

  it("escreve o prazo do jeito que a cliente entende (horário de Brasília)", () => {
    expect(formatDeadline(computeDueAt(now, 120), now)).toBe("hoje às 12:00");
    expect(formatDeadline(computeDueAt(now, 24 * 60), now)).toBe("amanhã às 10:00");
    expect(formatDeadline(computeDueAt(now, 48 * 60), now)).toMatch(/^sex\.?, 04\/12 às 10:00$/);
  });

  it("mostra o tempo restante curto para o painel", () => {
    expect(formatRemaining(computeDueAt(now, 30), now)).toBe("30 min");
    expect(formatRemaining(computeDueAt(now, 300), now)).toBe("5h");
    expect(formatRemaining(computeDueAt(now, -1), now)).toBe("expirado");
  });

  it("formata a janela e a contagem regressiva", () => {
    expect(formatWindow(5)).toBe("5 minutos");
    expect(formatWindow(60)).toBe("1 hora");
    expect(formatWindow(1440)).toBe("24 horas");
    expect(formatCountdown(4 * 60_000 + 32_000)).toBe("4:32");
    expect(formatCountdown(3_723_000)).toBe("1:02:03");
    expect(formatCountdown(-5)).toBe("0:00");
  });
});
