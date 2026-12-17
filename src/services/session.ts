import { randomBytes } from "node:crypto";
import { ServiceError } from "@/services/errors";
import { readCookie, writeCookie } from "@/services/http";

export async function anonId(request: Request): Promise<string> {
  const existing = await readCookie("sg_anon");
  if (existing && /^[a-f0-9]{32}$/.test(existing)) return existing;
  const created = randomBytes(16).toString("hex");
  await writeCookie(request, "sg_anon", created, 60 * 60 * 24 * 400);
  return created;
}

export async function requireDevice(): Promise<string> {
  const device = await readCookie("sg_dev");
  if (!device || device.length < 16) throw new ServiceError("need_device");
  return device;
}
