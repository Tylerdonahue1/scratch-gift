import { NextResponse, type NextRequest } from "next/server";

function randomHex(size: number): string {
  const bytes = new Uint8Array(size);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  if (request.cookies.get("sg_dev")) return response;
  const secure = request.nextUrl.protocol === "https:";
  response.cookies.set("sg_dev", randomHex(16), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure,
    maxAge: 60 * 60 * 24 * 400,
  });
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|mock/).*)"],
};
