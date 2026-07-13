import { NextRequest } from "next/server";
import { readFile } from "fs/promises";
import { prisma } from "@/lib/db";
import {
  resolveUploadPath,
  safeContentDisposition,
} from "@/lib/files";
import { jsonError, requireSession } from "@/lib/api";
import { canViewProposal } from "@/lib/proposal-access";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { error, session } = await requireSession();
  if (error) return error;
  const { id } = await ctx.params;

  const attachment = await prisma.attachment.findUnique({
    where: { id },
    include: {
      proposal: {
        select: { applicantId: true, reviewerId: true, status: true },
      },
      query: {
        include: {
          proposal: {
            select: { applicantId: true, reviewerId: true, status: true },
          },
        },
      },
    },
  });
  if (!attachment) {
    return jsonError("Not found", 404);
  }

  const proposal = attachment.proposal ?? attachment.query?.proposal;
  if (!proposal || !canViewProposal(session!.user, proposal)) {
    return jsonError("Forbidden", 403);
  }

  const filePath = resolveUploadPath(attachment.storagePath);
  if (!filePath) {
    return jsonError("Invalid file path", 400);
  }

  try {
    const buffer = await readFile(filePath);
    return new Response(buffer, {
      headers: {
        "Content-Type": attachment.mimeType || "application/octet-stream",
        "Content-Disposition": safeContentDisposition(attachment.fileName),
        "Content-Length": String(buffer.length),
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return jsonError("File missing", 404);
  }
}
