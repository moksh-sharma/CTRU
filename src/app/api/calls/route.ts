import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { jsonError, jsonOk, requireSession } from "@/lib/api";
import { writeAudit } from "@/lib/rbac";

export async function GET() {
  const calls = await prisma.callForProposal.findMany({
    orderBy: { openDate: "desc" },
  });
  return jsonOk({ calls });
}

export async function POST(req: NextRequest) {
  const { error, session } = await requireSession(["ADMIN"]);
  if (error) return error;
  const body = await req.json();
  const schema = z.object({
    title: z.string().min(5),
    thematicArea: z.string().min(2),
    openDate: z.string(),
    closeDate: z.string(),
    status: z.enum(["OPEN", "UPCOMING", "CLOSED"]),
    description: z.string().optional(),
  });
  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.message);

  const call = await prisma.callForProposal.create({
    data: {
      title: parsed.data.title,
      thematicArea: parsed.data.thematicArea,
      openDate: new Date(parsed.data.openDate),
      closeDate: new Date(parsed.data.closeDate),
      status: parsed.data.status,
      description: parsed.data.description,
    },
  });

  await writeAudit({
    userId: session!.user.id,
    action: "CALL_CREATE",
    entityType: "CallForProposal",
    entityId: call.id,
  });

  return jsonOk({ call }, 201);
}

export async function PATCH(req: NextRequest) {
  const { error, session } = await requireSession(["ADMIN"]);
  if (error) return error;
  const body = await req.json();
  const schema = z.object({
    id: z.string().min(1),
    title: z.string().min(5).optional(),
    thematicArea: z.string().min(2).optional(),
    openDate: z.string().optional(),
    closeDate: z.string().optional(),
    status: z.enum(["OPEN", "UPCOMING", "CLOSED"]).optional(),
    description: z.string().optional().nullable(),
  });
  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.message);

  const existing = await prisma.callForProposal.findUnique({
    where: { id: parsed.data.id },
  });
  if (!existing) return jsonError("Call not found", 404);

  const call = await prisma.callForProposal.update({
    where: { id: parsed.data.id },
    data: {
      ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
      ...(parsed.data.thematicArea !== undefined
        ? { thematicArea: parsed.data.thematicArea }
        : {}),
      ...(parsed.data.status !== undefined
        ? { status: parsed.data.status }
        : {}),
      ...(parsed.data.description !== undefined
        ? { description: parsed.data.description }
        : {}),
      ...(parsed.data.openDate
        ? { openDate: new Date(parsed.data.openDate) }
        : {}),
      ...(parsed.data.closeDate
        ? { closeDate: new Date(parsed.data.closeDate) }
        : {}),
    },
  });
  await writeAudit({
    userId: session!.user.id,
    action: "CALL_UPDATE",
    entityType: "CallForProposal",
    entityId: call.id,
  });
  return jsonOk({ call });
}
