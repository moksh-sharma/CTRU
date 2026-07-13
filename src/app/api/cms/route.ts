import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { jsonError, jsonOk, requireSession } from "@/lib/api";
import { writeAudit } from "@/lib/rbac";

export async function GET() {
  const announcements = await prisma.announcement.findMany({
    where: { active: true },
    orderBy: { date: "desc" },
  });
  const resources = await prisma.resourceItem.findMany({
    orderBy: { createdAt: "desc" },
  });
  const events = await prisma.eventItem.findMany({
    orderBy: { date: "asc" },
  });
  return jsonOk({ announcements, resources, events });
}

export async function POST(req: NextRequest) {
  const { error, session } = await requireSession(["ADMIN"]);
  if (error) return error;
  const body = await req.json();

  if (body.type === "announcement") {
    const parsed = z.object({ text: z.string().min(5) }).safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message);
    const item = await prisma.announcement.create({
      data: { text: parsed.data.text },
    });
    await writeAudit({
      userId: session!.user.id,
      action: "CMS_ANNOUNCEMENT",
      entityType: "Announcement",
      entityId: item.id,
    });
    return jsonOk({ item }, 201);
  }

  if (body.type === "resource") {
    const parsed = z
      .object({
        title: z.string().min(2),
        category: z.string().min(2),
        url: z.string().optional(),
      })
      .safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message);
    const item = await prisma.resourceItem.create({ data: parsed.data });
    return jsonOk({ item }, 201);
  }

  if (body.type === "event") {
    const parsed = z
      .object({
        title: z.string().min(2),
        date: z.string(),
        venue: z.string().min(2),
        note: z.string().optional(),
      })
      .safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message);
    const item = await prisma.eventItem.create({
      data: {
        title: parsed.data.title,
        date: new Date(parsed.data.date),
        venue: parsed.data.venue,
        note: parsed.data.note,
      },
    });
    return jsonOk({ item }, 201);
  }

  return jsonError("Unknown CMS type");
}
