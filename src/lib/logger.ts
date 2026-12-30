type LogLevel = "info" | "warn" | "error";

export function maskPhone(phone: string): string {
  if (phone.length < 4) return "****";
  return `******${phone.slice(-4)}`;
}

export function logEvent(
  level: LogLevel,
  event: string,
  meta: Record<string, unknown> = {}
): void {
  const entry = {
    ts: new Date().toISOString(),
    level,
    event,
    ...meta,
  };
  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.info(line);
  }
}
