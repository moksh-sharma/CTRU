import type { Role } from "./rbac";
import { NextResponse } from "next/server";
import { auth } from "./auth";

export async function requireSession(roles?: Role[]) {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
      session: null,
    };
  }

  // Re-check active + role from DB so deactivation / role changes apply mid-session
  const { prisma } = await import("./db");
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { active: true, role: true, name: true, email: true },
  });
  if (!dbUser || !dbUser.active) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
      session: null,
    };
  }
  session.user.role = dbUser.role as Role;

  if (roles && !roles.includes(session.user.role)) {
    return {
      error: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
      session: null,
    };
  }
  return { error: null, session };
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function jsonError(message: string, status = 400) {
  // Prefer a single human-readable string (Zod may pass JSON of issues)
  let text = message;
  try {
    const parsed = JSON.parse(message) as { message?: string }[];
    if (Array.isArray(parsed) && parsed[0]?.message) {
      text = parsed.map((e) => e.message).filter(Boolean).join(". ");
    }
  } catch {
    /* already plain */
  }
  return NextResponse.json({ error: text }, { status });
}
