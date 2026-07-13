import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

const ROLE_PREFIX: Record<string, string[]> = {
  "/admin": ["ADMIN"],
  "/reviewer": ["REVIEWER"],
  "/committee": ["COMMITTEE"],
  "/authority": ["AUTHORITY"],
  "/applicant": ["INVESTIGATOR", "SPONSOR", "CRO", "SMO", "INSTITUTION"],
};

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const match = Object.keys(ROLE_PREFIX).find(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (!match) return NextResponse.next();

  const token = await getToken({
    req,
    secret: process.env.AUTH_SECRET,
  });

  if (!token?.role) {
    const login = new URL("/login", req.url);
    login.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(login);
  }

  const allowed = ROLE_PREFIX[match];
  if (!allowed.includes(String(token.role))) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/reviewer/:path*",
    "/committee/:path*",
    "/authority/:path*",
    "/applicant/:path*",
  ],
};
