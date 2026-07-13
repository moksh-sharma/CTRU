import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { jsonError, jsonOk, requireSession } from "@/lib/api";
import { writeAudit } from "@/lib/rbac";
import { auth } from "@/lib/auth";
import type { Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get("category");
  const district = req.nextUrl.searchParams.get("district");
  const q = req.nextUrl.searchParams.get("q");
  const all = req.nextUrl.searchParams.get("all") === "1";
  const session = await auth();

  const and: Prisma.EOIProfileWhereInput[] = [];

  if (category) and.push({ category });
  if (district) and.push({ district: { contains: district } });
  if (q) {
    and.push({
      OR: [
        { name: { contains: q } },
        { therapeuticArea: { contains: q } },
      ],
    });
  }

  if (all && session?.user?.role === "ADMIN") {
    // admin sees everything
  } else if (session?.user?.id) {
    and.push({
      OR: [{ status: "APPROVED" }, { submittedById: session.user.id }],
    });
  } else {
    and.push({ status: "APPROVED" });
  }

  const profiles = await prisma.eOIProfile.findMany({
    where: and.length ? { AND: and } : undefined,
    orderBy: { updatedAt: "desc" },
  });
  return jsonOk({ profiles });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const schema = z.object({
    category: z.enum(["PI", "INSTITUTION", "SPONSOR", "CRO", "SMO", "LABORATORY"]),
    name: z.string().min(2),
    district: z.string().min(2),
    therapeuticArea: z.string().min(2),
    accreditation: z.string().optional(),
    experience: z.string().optional(),
    contact: z.string().min(3),
  });
  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.message);

  const session = await auth();

  const profile = await prisma.eOIProfile.create({
    data: {
      ...parsed.data,
      submittedById: session?.user?.id,
      status: "PENDING",
    },
  });

  await writeAudit({
    userId: session?.user?.id,
    action: "EOI_SUBMIT",
    entityType: "EOIProfile",
    entityId: profile.id,
    details: `${profile.category} ${profile.name}`,
  });

  return jsonOk({ profile }, 201);
}

export async function PATCH(req: NextRequest) {
  const { error, session } = await requireSession(["ADMIN"]);
  if (error) return error;
  const body = await req.json();
  const schema = z.object({
    id: z.string(),
    status: z.enum(["PENDING", "APPROVED", "QUERY", "REJECTED"]),
  });
  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.message);

  const profile = await prisma.eOIProfile.update({
    where: { id: parsed.data.id },
    data: { status: parsed.data.status },
  });

  await writeAudit({
    userId: session!.user.id,
    action: "EOI_STATUS",
    entityType: "EOIProfile",
    entityId: profile.id,
    details: parsed.data.status,
  });

  return jsonOk({ profile });
}
