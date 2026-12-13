// Todas las fechas se calculan en hora de Colombia (Lambda corre en UTC).
const TIME_ZONE = "America/Bogota";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Hoy en formato YYYY-MM-DD */
export function todayString(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());
}

/** Mes actual en formato YYYY-MM */
export function currentMonth(): string {
  return todayString().slice(0, 7);
}

export function isValidDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function isValidMonth(value: string): boolean {
  return MONTH_RE.test(value);
}

export function daysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Primer y último día del mes: "2026-12" -> { from: "2026-12-01", to: "2026-12-31" } */
export function monthRange(month: string): { from: string; to: string } {
  const last = String(daysInMonth(month)).padStart(2, "0");
  return { from: `${month}-01`, to: `${month}-${last}` };
}

/** "2026-01" -> "2025-12" */
export function previousMonth(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

/** Días transcurridos del mes (para meses pasados, el mes completo) */
export function elapsedDays(month: string): number {
  const today = todayString();
  if (month < today.slice(0, 7)) return daysInMonth(month);
  if (month > today.slice(0, 7)) return 0;
  return Number(today.slice(8, 10));
}
