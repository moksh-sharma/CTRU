import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { jsonError, jsonOk, requireSession } from "@/lib/api";
import { writeAudit, APPLICANT_ROLES, type Role } from "@/lib/rbac";

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["INVESTIGATOR", "SPONSOR", "CRO", "SMO", "INSTITUTION"]),
  institution: z.string().optional(),
  designation: z.string().optional(),
  orcid: z.string().optional(),
  phone: z.string().optional(),
});

export async function GET() {
  const { error, session } = await requireSession(["ADMIN"]);
  if (error) return error;
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      institution: true,
      designation: true,
      active: true,
      createdAt: true,
    },
  });
  return jsonOk({ users, me: session!.user.id });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const mode = body.mode as string | undefined;

  // Admin creates internal user
  if (mode === "admin-create") {
    const { error, session } = await requireSession(["ADMIN"]);
    if (error) return error;
    const schema = z.object({
      name: z.string().min(2),
      email: z.string().email(),
      password: z.string().min(8),
      role: z.enum(["ADMIN", "REVIEWER", "COMMITTEE", "AUTHORITY"]),
      institution: z.string().optional(),
      designation: z.string().optional(),
    });
    const parsed = schema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message);
    const exists = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
    });
    if (exists) return jsonError("Email already registered", 409);
    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const { password: _password, ...profile } = parsed.data;
    const user = await prisma.user.create({
      data: {
        name: profile.name,
        email: profile.email.toLowerCase(),
        passwordHash,
        role: profile.role as Role,
        institution: profile.institution,
        designation: profile.designation,
      },
      select: { id: true, email: true, name: true, role: true },
    });
    await writeAudit({
      userId: session!.user.id,
      action: "USER_CREATE",
      entityType: "User",
      entityId: user.id,
      details: `Created ${user.role} ${user.email}`,
    });
    return jsonOk({ user }, 201);
  }

  // Self-registration for applicants
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.message);
  if (!APPLICANT_ROLES.includes(parsed.data.role as Role)) {
    return jsonError("Invalid applicant role");
  }
  const email = parsed.data.email.toLowerCase();
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return jsonError("Email already registered", 409);
  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email,
      passwordHash,
      role: parsed.data.role as Role,
      institution: parsed.data.institution,
      designation: parsed.data.designation,
      orcid: parsed.data.orcid,
      phone: parsed.data.phone,
    },
    select: { id: true, email: true, name: true, role: true },
  });
  await writeAudit({
    userId: user.id,
    action: "SELF_REGISTER",
    entityType: "User",
    entityId: user.id,
    details: `Registered as ${user.role}`,
  });
  return jsonOk({ user }, 201);
}
