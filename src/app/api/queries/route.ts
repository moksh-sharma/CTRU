import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { jsonError, jsonOk, requireSession } from "@/lib/api";
import { notifyUser, writeAudit } from "@/lib/rbac";
import { assertFileCount, saveUploadedFile } from "@/lib/files";
import { canTransition } from "@/lib/workflow";
import { canViewProposal } from "@/lib/proposal-access";

export async function GET() {
  const { error, session } = await requireSession();
  if (error) return error;

  const role = session!.user.role;
  const include = {
    proposal: { select: { id: true, reference: true, title: true, status: true } },
    raisedBy: { select: { name: true, role: true } },
    attachments: true,
  } as const;

  if (role === "ADMIN" || role === "COMMITTEE") {
    const queries = await prisma.query.findMany({
      include,
      orderBy: { createdAt: "desc" },
    });
    return jsonOk({ queries });
  }

  if (role === "REVIEWER") {
    const queries = await prisma.query.findMany({
      where: {
        proposal: {
          OR: [
            { reviewerId: session!.user.id },
            { status: "UNDER_SCIENTIFIC_REVIEW", reviewerId: null },
          ],
        },
      },
      include,
      orderBy: { createdAt: "desc" },
    });
    return jsonOk({ queries });
  }

  if (role === "AUTHORITY") {
    const queries = await prisma.query.findMany({
      where: {
        proposal: {
          status: {
            in: ["PENDING_FINAL_DECISION", "REVISION_REQUIRED", "APPROVED"],
          },
        },
      },
      include,
      orderBy: { createdAt: "desc" },
    });
    return jsonOk({ queries });
  }

  const mine = await prisma.proposal.findMany({
    where: { applicantId: session!.user.id },
    select: { id: true },
  });
  const queries = await prisma.query.findMany({
    where: { proposalId: { in: mine.map((p) => p.id) } },
    include,
    orderBy: { createdAt: "desc" },
  });
  return jsonOk({ queries });
}

export async function POST(req: NextRequest) {
  const { error, session } = await requireSession([
    "ADMIN",
    "REVIEWER",
    "COMMITTEE",
  ]);
  if (error) return error;

  const body = await req.json();
  const schema = z.object({
    proposalId: z.string(),
    question: z.string().min(5),
  });
  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.message);

  const proposal = await prisma.proposal.findUnique({
    where: { id: parsed.data.proposalId },
  });
  if (!proposal) return jsonError("Proposal not found", 404);

  if (!canViewProposal(session!.user, proposal)) {
    return jsonError("Forbidden", 403);
  }

  if (!canTransition(proposal.status, "QUERY_RAISED", session!.user.role)) {
    return jsonError(
      `Cannot raise a query while proposal is ${proposal.status}`
    );
  }

  const query = await prisma.query.create({
    data: {
      proposalId: proposal.id,
      raisedById: session!.user.id,
      roleLabel: session!.user.role,
      question: parsed.data.question,
    },
  });

  await prisma.proposal.update({
    where: { id: proposal.id },
    data: {
      status: "QUERY_RAISED",
      history: {
        create: {
          status: "QUERY_RAISED",
          byUser: session!.user.name,
          note: parsed.data.question.slice(0, 120),
        },
      },
    },
  });

  await notifyUser(
    proposal.applicantId,
    "Query raised on your proposal",
    `${proposal.reference}: ${parsed.data.question.slice(0, 100)}`
  );
  await writeAudit({
    userId: session!.user.id,
    action: "QUERY_RAISE",
    entityType: "Query",
    entityId: query.id,
    details: proposal.reference,
  });

  return jsonOk({ query }, 201);
}

export async function PATCH(req: NextRequest) {
  const { error, session } = await requireSession([
    "INVESTIGATOR",
    "SPONSOR",
    "CRO",
    "SMO",
    "INSTITUTION",
  ]);
  if (error) return error;

  const contentType = req.headers.get("content-type") || "";
  let queryId = "";
  let response = "";
  let files: File[] = [];

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    queryId = String(form.get("queryId") || "");
    response = String(form.get("response") || "");
    files = form.getAll("files").filter((f): f is File => f instanceof File);
  } else {
    const body = await req.json();
    queryId = body.queryId;
    response = body.response;
  }

  if (!queryId || !response?.trim()) {
    return jsonError("queryId and response required");
  }

  try {
    assertFileCount(files.length);
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : "Too many files");
  }

  const query = await prisma.query.findUnique({
    where: { id: queryId },
    include: { proposal: true },
  });
  if (!query) return jsonError("Query not found", 404);
  if (query.proposal.applicantId !== session!.user.id) {
    return jsonError("Forbidden", 403);
  }
  if (query.status !== "PENDING") {
    return jsonError("This query has already been answered");
  }
  if (query.proposal.status !== "QUERY_RAISED") {
    return jsonError("Proposal is not awaiting a query response");
  }

  try {
    for (const file of files) {
      const saved = await saveUploadedFile(file);
      await prisma.attachment.create({
        data: { queryId: query.id, ...saved },
      });
    }
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : "Upload failed");
  }

  const updated = await prisma.query.update({
    where: { id: query.id },
    data: { response: response.trim(), status: "RESPONDED" },
    include: { attachments: true },
  });

  await prisma.proposal.update({
    where: { id: query.proposalId },
    data: {
      status: "RESPONSE_SUBMITTED",
      history: {
        create: {
          status: "RESPONSE_SUBMITTED",
          byUser: session!.user.name,
          note:
            files.length > 0
              ? `Response with ${files.length} file(s)`
              : "Response submitted",
        },
      },
    },
  });

  await writeAudit({
    userId: session!.user.id,
    action: "QUERY_RESPOND",
    entityType: "Query",
    entityId: query.id,
  });

  return jsonOk({ query: updated });
}
