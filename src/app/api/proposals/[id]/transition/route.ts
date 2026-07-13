import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { jsonError, jsonOk, requireSession } from "@/lib/api";
import { notifyUser, writeAudit, type ProposalStatus } from "@/lib/rbac";
import { canTransition } from "@/lib/workflow";
import {
  canViewProposal,
  isApplicantRole,
  submissionBlockers,
} from "@/lib/proposal-access";

type Ctx = { params: Promise<{ id: string }> };

const schema = z.object({
  status: z.string(),
  note: z.string().optional(),
  reviewerId: z.string().optional(),
  score: z.number().int().min(0).max(100).optional(),
  recommendation: z.string().optional(),
  publishRegistry: z.boolean().optional(),
});

export async function POST(req: NextRequest, ctx: Ctx) {
  const { error, session } = await requireSession();
  if (error) return error;
  const { id } = await ctx.params;
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return jsonError(parsed.error.message);

  const proposal = await prisma.proposal.findFirst({
    where: { OR: [{ id }, { reference: id }] },
    include: { _count: { select: { attachments: true } } },
  });
  if (!proposal) return jsonError("Proposal not found", 404);

  const to = parsed.data.status as ProposalStatus;
  const role = session!.user.role;

  if (!canViewProposal(session!.user, proposal) && !isApplicantRole(role)) {
    return jsonError("Forbidden", 403);
  }

  if (!canTransition(proposal.status, to, role)) {
    return jsonError(
      `Transition ${proposal.status} → ${to} not allowed for role ${role}`
    );
  }

  if (isApplicantRole(role) && proposal.applicantId !== session!.user.id) {
    return jsonError("Forbidden", 403);
  }

  if (
    role === "REVIEWER" &&
    proposal.reviewerId &&
    proposal.reviewerId !== session!.user.id
  ) {
    return jsonError("Forbidden", 403);
  }

  // Block incomplete draft/revision submissions via transition API
  if (
    to === "SUBMITTED" &&
    ["DRAFT", "REVISION_REQUIRED"].includes(proposal.status)
  ) {
    const blocker = submissionBlockers(proposal, proposal._count.attachments);
    if (blocker) return jsonError(blocker);
  }

  // Privileged fields are role-gated
  const data: {
    status: ProposalStatus;
    reviewerId?: string | null;
    score?: number;
    recommendation?: string;
  } = { status: to };

  if (role === "ADMIN" && parsed.data.reviewerId) {
    const reviewer = await prisma.user.findFirst({
      where: { id: parsed.data.reviewerId, role: "REVIEWER", active: true },
    });
    if (!reviewer) return jsonError("Invalid reviewer");
    data.reviewerId = reviewer.id;
  }

  if (to === "UNDER_SCIENTIFIC_REVIEW" && !data.reviewerId && role === "ADMIN") {
    const reviewer = await prisma.user.findFirst({
      where: { role: "REVIEWER", active: true },
    });
    if (reviewer) data.reviewerId = reviewer.id;
  }

  if (role === "REVIEWER") {
    if (parsed.data.score != null) data.score = parsed.data.score;
    if (parsed.data.recommendation) {
      data.recommendation = parsed.data.recommendation;
    }
    if (to === "COMMITTEE_REVIEW" && data.score == null && proposal.score == null) {
      return jsonError("Score is required before forwarding to committee");
    }
    if (
      to === "COMMITTEE_REVIEW" &&
      !data.recommendation &&
      !proposal.recommendation
    ) {
      return jsonError("Recommendation is required before forwarding to committee");
    }
  }

  // Registry publish: ADMIN only when status becomes PUBLISHED
  if (parsed.data.publishRegistry && !(role === "ADMIN" && to === "PUBLISHED")) {
    return jsonError(
      "Only administrators can publish to the registry when setting status to PUBLISHED",
      403
    );
  }
  const publishRegistry = role === "ADMIN" && to === "PUBLISHED";

  const updated = await prisma.proposal.update({
    where: { id: proposal.id },
    data: {
      ...data,
      history: {
        create: {
          status: to,
          byUser: session!.user.name,
          note: parsed.data.note,
        },
      },
    },
    include: {
      history: { orderBy: { createdAt: "asc" } },
      attachments: true,
      reviewer: { select: { id: true, name: true, email: true } },
    },
  });

  await writeAudit({
    userId: session!.user.id,
    action: "PROPOSAL_TRANSITION",
    entityType: "Proposal",
    entityId: proposal.id,
    details: `${proposal.status} → ${to}`,
  });

  await notifyUser(
    proposal.applicantId,
    "Proposal status updated",
    `${proposal.reference} is now ${to.replaceAll("_", " ")}`
  );

  if (to === "UNDER_SCIENTIFIC_REVIEW" && updated.reviewerId) {
    await notifyUser(
      updated.reviewerId,
      "Review assignment",
      `You have been assigned ${proposal.reference}`
    );
  }

  let trial = null;
  if (publishRegistry) {
    const existing = await prisma.trialRecord.findFirst({
      where: { proposalRef: proposal.reference },
    });
    if (existing) {
      trial = existing;
    } else {
      const count = await prisma.trialRecord.count();
      const registryId = `MH-CT-${String(count + 1).padStart(4, "0")}`;
      trial = await prisma.trialRecord.create({
        data: {
          registryId,
          ctriNumber: proposal.ctriNumber,
          title: proposal.title,
          pi: proposal.piName,
          sponsor: "CTRU / CHAKRA",
          site: proposal.institution,
          district: "Maharashtra",
          phase: proposal.studyType,
          therapeuticArea: proposal.thematicArea,
          recruitment: "Enrolling",
          startDate: new Date(),
          synopsis: proposal.abstract,
          proposalRef: proposal.reference,
        },
      });
      await prisma.proposal.update({
        where: { id: proposal.id },
        data: {
          history: {
            create: {
              status: "PUBLISHED",
              byUser: session!.user.name,
              note: `Registry ${registryId}`,
            },
          },
        },
      });
    }
  }

  return jsonOk({ proposal: updated, trial });
}
