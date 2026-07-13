import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { jsonError, jsonOk, requireSession } from "@/lib/api";
import { APPLICANT_ROLES } from "@/lib/rbac";
import { canViewProposal } from "@/lib/proposal-access";

type Ctx = { params: Promise<{ id: string }> };

const updateSchema = z.object({
  title: z.string().min(5).optional(),
  abstract: z.string().optional(),
  thematicArea: z.string().optional(),
  studyType: z.string().optional(),
  objectives: z.string().optional(),
  methodology: z.string().optional(),
  outcomes: z.string().optional(),
  duration: z.string().optional(),
  piName: z.string().min(2).optional(),
  piEmail: z.string().email().optional().or(z.literal("")),
  coInvestigators: z.string().optional().nullable(),
  institution: z.string().optional(),
  budgetTotal: z.string().optional(),
  budgetHeads: z.string().optional().nullable(),
  budgetJustification: z.string().optional().nullable(),
  iecStatus: z.string().optional(),
  ctriNumber: z.string().optional().nullable(),
});

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { error, session } = await requireSession();
  if (error) return error;
  const { id } = await ctx.params;

  const proposal = await prisma.proposal.findFirst({
    where: {
      OR: [{ id }, { reference: id }],
    },
    include: {
      history: { orderBy: { createdAt: "asc" } },
      attachments: true,
      queries: {
        include: {
          attachments: true,
          raisedBy: { select: { name: true, role: true } },
        },
        orderBy: { createdAt: "desc" },
      },
      milestones: true,
      applicant: { select: { id: true, name: true, email: true, role: true } },
      reviewer: { select: { id: true, name: true, email: true } },
      call: true,
    },
  });

  if (!proposal) return jsonError("Proposal not found", 404);

  if (!canViewProposal(session!.user, proposal)) {
    return jsonError("Forbidden", 403);
  }

  return jsonOk({ proposal });
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const { error, session } = await requireSession(APPLICANT_ROLES);
  if (error) return error;
  const { id } = await ctx.params;
  const parsed = updateSchema.safeParse(await req.json());
  if (!parsed.success) {
    return jsonError(parsed.error.issues.map((i) => i.message).join(". "));
  }

  const proposal = await prisma.proposal.findFirst({
    where: { OR: [{ id }, { reference: id }], applicantId: session!.user.id },
  });
  if (!proposal) return jsonError("Proposal not found", 404);
  if (!["DRAFT", "REVISION_REQUIRED"].includes(proposal.status)) {
    return jsonError("Only draft/revision proposals can be edited");
  }

  const body = parsed.data;
  const updated = await prisma.proposal.update({
    where: { id: proposal.id },
    data: {
      ...(body.title !== undefined ? { title: body.title } : {}),
      ...(body.abstract !== undefined ? { abstract: body.abstract } : {}),
      ...(body.thematicArea !== undefined
        ? { thematicArea: body.thematicArea }
        : {}),
      ...(body.studyType !== undefined ? { studyType: body.studyType } : {}),
      ...(body.objectives !== undefined ? { objectives: body.objectives } : {}),
      ...(body.methodology !== undefined
        ? { methodology: body.methodology }
        : {}),
      ...(body.outcomes !== undefined ? { outcomes: body.outcomes } : {}),
      ...(body.duration !== undefined ? { duration: body.duration } : {}),
      ...(body.piName !== undefined ? { piName: body.piName } : {}),
      ...(body.piEmail !== undefined ? { piEmail: body.piEmail } : {}),
      ...(body.coInvestigators !== undefined
        ? { coInvestigators: body.coInvestigators }
        : {}),
      ...(body.institution !== undefined
        ? { institution: body.institution }
        : {}),
      ...(body.budgetTotal !== undefined
        ? { budgetTotal: body.budgetTotal }
        : {}),
      ...(body.budgetHeads !== undefined
        ? { budgetHeads: body.budgetHeads }
        : {}),
      ...(body.budgetJustification !== undefined
        ? { budgetJustification: body.budgetJustification }
        : {}),
      ...(body.iecStatus !== undefined ? { iecStatus: body.iecStatus } : {}),
      ...(body.ctriNumber !== undefined ? { ctriNumber: body.ctriNumber } : {}),
    },
    include: { attachments: true, history: true },
  });

  return jsonOk({ proposal: updated });
}
