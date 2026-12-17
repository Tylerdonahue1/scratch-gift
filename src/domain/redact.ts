const SECRET_KEY = /token|code|pin|secret|authorization|cookie|password|card/i;
const EMAIL_KEY = /email/i;
const EMAIL_VALUE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const MOCK_CODE = /MOCK-[A-Z0-9-]{4,}/g;
const LONG_TOKEN = /\b[0-9A-Za-z]{22}\b/g;

function maskEmail(value: string): string {
  const at = value.indexOf("@");
  if (at <= 0) return "[redacted]";
  return `${value.slice(0, 1)}***@${value.slice(at + 1)}`;
}

export function redactString(value: string): string {
  return value.replace(EMAIL_VALUE, (email) => maskEmail(email)).replace(MOCK_CODE, "[redacted]").replace(LONG_TOKEN, "[redacted]");
}

export function redactValue(value: unknown, key?: string): unknown {
  if (key && SECRET_KEY.test(key)) return "[redacted]";
  if (key && EMAIL_KEY.test(key) && typeof value === "string") return maskEmail(value);
  if (typeof value === "string") return redactString(value);
  if (Array.isArray(value)) return value.map((item) => redactValue(item));
  if (value && typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [childKey, child] of Object.entries(value)) {
      output[childKey] = redactValue(child, childKey);
    }
    return output;
  }
  return value;
}

export function logInfo(message: string, fields: Record<string, unknown> = {}): void {
  console.log(JSON.stringify({ level: "info", message: redactString(message), ...(redactValue(fields) as object) }));
}

export function logError(message: string, fields: Record<string, unknown> = {}): void {
  console.error(JSON.stringify({ level: "error", message: redactString(message), ...(redactValue(fields) as object) }));
}
