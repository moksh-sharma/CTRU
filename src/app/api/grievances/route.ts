import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { jsonError, jsonOk, requireSession } from "@/lib/api";
import { APPLICANT_ROLES, writeAudit } from "@/lib/rbac";

export async function GET() {
  const { error, session } = await requireSession();
  if (error) return error;

  if (session!.user.role === "ADMIN") {
    const grievances = await prisma.grievance.findMany({
      include: { applicant: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
    });
    return jsonOk({ grievances });
  }

  const grievances = await prisma.grievance.findMany({
    where: { applicantId: session!.user.id },
    orderBy: { createdAt: "desc" },
  });
  return jsonOk({ grievances });
}

export async function POST(req: NextRequest) {
  const { error, session } = await requireSession(APPLICANT_ROLES);
  if (error) return error;
  const body = await req.json();
  const parsed = z
    .object({
      subject: z.string().min(3),
      description: z.string().min(5),
    })
    .safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.message);

  const count = await prisma.grievance.count();
  const reference = `GRV-${new Date().getFullYear()}-${String(count + 1).padStart(4, "0")}`;

  const grievance = await prisma.grievance.create({
    data: {
      reference,
      subject: parsed.data.subject,
      description: parsed.data.description,
      applicantId: session!.user.id,
    },
  });

  await writeAudit({
    userId: session!.user.id,
    action: "GRIEVANCE_CREATE",
    entityType: "Grievance",
    entityId: grievance.id,
  });

  return jsonOk({ grievance }, 201);
}

export async function PATCH(req: NextRequest) {
  const { error, session } = await requireSession(["ADMIN"]);
  if (error) return error;
  const body = await req.json();
  const parsed = z
    .object({
      id: z.string(),
      status: z.enum(["OPEN", "IN_PROGRESS", "CLOSED"]),
    })
    .safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.message);

  const grievance = await prisma.grievance.update({
    where: { id: parsed.data.id },
    data: { status: parsed.data.status },
  });

  await writeAudit({
    userId: session!.user.id,
    action: "GRIEVANCE_UPDATE",
    entityType: "Grievance",
    entityId: grievance.id,
    details: parsed.data.status,
  });

  return jsonOk({ grievance });
}
