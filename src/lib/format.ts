const JAKARTA_TIME_ZONE = "Asia/Jakarta";
const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

export function formatRupiah(value: number | string): string {
  const amount = typeof value === "number" ? value : Number(value);
  return (
    "Rp\u00A0" +
    (Number.isFinite(amount) ? Math.round(amount) : 0).toLocaleString("id-ID")
  );
}

export function formatNumber(value: number): string {
  return value.toLocaleString("id-ID");
}

export function formatQty(qty: number | string, unit: string): string {
  const value = typeof qty === "number" ? qty : Number(qty);
  if (unit === "pcs") return `${Math.round(value)} pcs`;
  return `${value.toFixed(1).replace(".", ",")} kg`;
}

export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: JAKARTA_TIME_ZONE,
  }).format(date);
}

export function formatDateLong(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: JAKARTA_TIME_ZONE,
  }).format(date);
}

export function formatTime(value: Date | string | null | undefined): string {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: JAKARTA_TIME_ZONE,
  })
    .format(date)
    .replace(":", ".");
}

export function formatDateTime(
  value: Date | string | null | undefined,
): string {
  if (!value) return "-";
  return `${formatDate(value)}, ${formatTime(value)}`;
}

export function formatDateInput(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: JAKARTA_TIME_ZONE,
  }).formatToParts(date);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function formatTimeInput(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: JAKARTA_TIME_ZONE,
  }).format(date);
}

/** Combines an input date (YYYY-MM-DD) and time (HH:mm) as Jakarta time. */
export function jakartaDateTimeToIso(
  dateInput: string,
  timeInput: string,
): string | null {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(dateInput) ||
    !/^\d{2}:\d{2}$/.test(timeInput)
  ) {
    return null;
  }
  const date = new Date(`${dateInput}T${timeInput}:00+07:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** The UTC instant for 00:00 today in Jakarta. WIB has no daylight saving. */
export function startOfJakartaDay(date = new Date()): Date {
  const shifted = new Date(date.getTime() + JAKARTA_OFFSET_MS);
  return new Date(
    Date.UTC(
      shifted.getUTCFullYear(),
      shifted.getUTCMonth(),
      shifted.getUTCDate(),
    ) - JAKARTA_OFFSET_MS,
  );
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function normalizePhone(value: string): string {
  return value.replace(/\D/g, "");
}

export function maskPhone(value: string): string {
  const digits = normalizePhone(value);
  if (digits.length < 6) return "••••";
  return `${digits.slice(0, 4)}-••••-${digits.slice(-4)}`;
}

export function phoneForDisplay(value: string): string {
  const digits = normalizePhone(value);
  if (digits.length < 8) return value;
  return `${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8)}`;
}

export function todayLabel(): string {
  return formatDateLong(new Date());
}
