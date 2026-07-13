import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { jsonOk, requireSession } from "@/lib/api";

export async function GET(req: NextRequest) {
  // Phase I: admin-side registry; allow authenticated internal users
  const { error } = await requireSession(["ADMIN", "AUTHORITY", "COMMITTEE"]);
  if (error) {
    // Also allow listing for authenticated users in Phase I demo of admin registry
    // Public blocked until Phase II
    return error;
  }

  const district = req.nextUrl.searchParams.get("district");
  const status = req.nextUrl.searchParams.get("status");
  const phase = req.nextUrl.searchParams.get("phase");
  const q = req.nextUrl.searchParams.get("q");

  const trials = await prisma.trialRecord.findMany({
    where: {
      ...(district ? { district: { contains: district } } : {}),
      ...(status ? { status: status as never } : {}),
      ...(phase ? { phase: { contains: phase } } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q } },
              { pi: { contains: q } },
              { site: { contains: q } },
              { therapeuticArea: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
  });

  return jsonOk({ trials });
}
