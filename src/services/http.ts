import { cookies } from "next/headers";
import { getEnv } from "@/config/env";
import { logError } from "@/domain/redact";
import { ServiceError } from "@/services/errors";

export function requestOrigin(request: Request): string {
  const configured = getEnv().giftLinkBaseUrl;
  if (configured) return configured.replace(/\/$/, "");
  return new URL(request.url).origin;
}

export function assertOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (origin) {
    let originHost = "";
    try {
      originHost = new URL(origin).host;
    } catch {
      throw new ServiceError("bad_origin");
    }
    if (!host || originHost !== host) throw new ServiceError("bad_origin");
    return;
  }
  if (fetchSite === "same-origin" || fetchSite === "none") return;
  throw new ServiceError("bad_origin");
}

export async function readJson(request: Request): Promise<unknown> {
  assertOrigin(request);
  const type = request.headers.get("content-type") ?? "";
  if (!type.includes("application/json")) throw new ServiceError("bad_content_type");
  try {
    return await request.json();
  } catch {
    throw new ServiceError("bad_json");
  }
}

export function publicError(error: unknown): Response {
  if (error instanceof ServiceError) {
    const status = error.code === "not_found" ? 404 : error.code === "rate_limited" ? 429 : 400;
    return Response.json({ error: error.code }, { status });
  }
  logError("request_failed", { name: error instanceof Error ? error.name : "Error" });
  return Response.json({ error: "server" }, { status: 500 });
}

export async function readCookie(name: string): Promise<string | null> {
  const jar = await cookies();
  return jar.get(name)?.value ?? null;
}

export async function writeCookie(request: Request, name: string, value: string, maxAgeSeconds: number): Promise<void> {
  const jar = await cookies();
  jar.set(name, value, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: new URL(request.url).protocol === "https:",
    maxAge: maxAgeSeconds,
  });
}

export function clientIp(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? null;
  return null;
}

export function isAdmin(request: Request, adminCookie: string | null): boolean {
  const env = getEnv();
  if (env.allowTestHooks && request.headers.get("x-test-admin") === "1") return true;
  if (!adminCookie) return false;
  return env.adminEmails.includes(adminCookie.toLowerCase());
}
