import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { jsonError, jsonOk, requireSession } from "@/lib/api";
import {
  APPLICANT_ROLES,
  notifyUser,
  writeAudit,
  type ProposalStatus,
} from "@/lib/rbac";
import { saveUploadedFile } from "@/lib/files";

const proposalSchema = z.object({
  title: z.string().min(1),
  abstract: z.string().optional().default(""),
  thematicArea: z.string().optional().default("Translational & Clinical Research"),
  studyType: z.string().optional().default("Interventional"),
  objectives: z.string().optional().default(""),
  methodology: z.string().optional().default(""),
  outcomes: z.string().optional().default(""),
  duration: z.string().optional().default("12 months"),
  piName: z.string().min(1),
  piEmail: z.string().optional().default(""),
  coInvestigators: z.string().optional(),
  institution: z.string().optional().default(""),
  budgetTotal: z.string().optional().default(""),
  budgetHeads: z.string().optional(),
  budgetJustification: z.string().optional(),
  iecStatus: z.string().optional().default("Pending"),
  ctriNumber: z.string().optional(),
  callId: z.string().optional(),
  status: z.enum(["DRAFT", "SUBMITTED"]).default("DRAFT"),
}).superRefine((data, ctx) => {
  if (data.status !== "SUBMITTED") return;
  const need = (field: string, min: number, label: string) => {
    const v = String((data as Record<string, unknown>)[field] ?? "");
    if (v.trim().length < min) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${label} is required for submission`,
        path: [field],
      });
    }
  };
  need("title", 5, "Title");
  need("abstract", 20, "Abstract");
  need("objectives", 2, "Objectives");
  need("methodology", 2, "Methodology");
  need("outcomes", 2, "Outcomes");
  need("institution", 2, "Institution");
  need("budgetTotal", 1, "Budget");
  need("piName", 2, "PI name");
  if (!data.piEmail || !z.string().email().safeParse(data.piEmail).success) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Valid PI email is required for submission",
      path: ["piEmail"],
    });
  }
});

export async function GET(req: NextRequest) {
  const { error, session } = await requireSession();
  if (error) return error;

  const scope = req.nextUrl.searchParams.get("scope");
  const role = session!.user.role;

  if (role === "ADMIN" || scope === "all") {
    if (role !== "ADMIN" && scope === "all") {
      return jsonError("Forbidden", 403);
    }
    const proposals = await prisma.proposal.findMany({
      include: {
        history: { orderBy: { createdAt: "asc" } },
        attachments: true,
        applicant: { select: { id: true, name: true, email: true } },
        reviewer: { select: { id: true, name: true, email: true } },
        queries: { include: { attachments: true, raisedBy: { select: { name: true } } } },
      },
      orderBy: { updatedAt: "desc" },
    });
    return jsonOk({ proposals });
  }

  if (role === "REVIEWER") {
    const proposals = await prisma.proposal.findMany({
      where: {
        OR: [
          { reviewerId: session!.user.id },
          { status: "UNDER_SCIENTIFIC_REVIEW", reviewerId: null },
        ],
      },
      include: {
        history: { orderBy: { createdAt: "asc" } },
        attachments: true,
        queries: true,
      },
      orderBy: { updatedAt: "desc" },
    });
    return jsonOk({ proposals });
  }

  if (role === "COMMITTEE") {
    const proposals = await prisma.proposal.findMany({
      where: { status: "COMMITTEE_REVIEW" },
      include: {
        history: { orderBy: { createdAt: "asc" } },
        attachments: true,
        reviewer: { select: { name: true } },
      },
      orderBy: { updatedAt: "desc" },
    });
    return jsonOk({ proposals });
  }

  if (role === "AUTHORITY") {
    const proposals = await prisma.proposal.findMany({
      where: {
        status: { in: ["PENDING_FINAL_DECISION", "REVISION_REQUIRED", "APPROVED"] },
      },
      include: {
        history: { orderBy: { createdAt: "asc" } },
        attachments: true,
      },
      orderBy: { updatedAt: "desc" },
    });
    return jsonOk({ proposals });
  }

  // Applicants
  const proposals = await prisma.proposal.findMany({
    where: { applicantId: session!.user.id },
    include: {
      history: { orderBy: { createdAt: "asc" } },
      attachments: true,
      queries: { include: { attachments: true } },
    },
    orderBy: { updatedAt: "desc" },
  });
  return jsonOk({ proposals });
}

export async function POST(req: NextRequest) {
  const { error, session } = await requireSession(APPLICANT_ROLES);
  if (error) return error;

  const contentType = req.headers.get("content-type") || "";
  let data: z.infer<typeof proposalSchema>;
  let files: File[] = [];

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    let payload: unknown;
    try {
      payload = JSON.parse(String(form.get("payload") || "{}"));
    } catch {
      return jsonError("Invalid proposal payload");
    }
    const parsed = proposalSchema.safeParse(payload);
    if (!parsed.success) {
      return jsonError(parsed.error.issues.map((i) => i.message).join(". "));
    }
    data = parsed.data;
    files = form.getAll("files").filter((f): f is File => f instanceof File);
  } else {
    const body = await req.json();
    const parsed = proposalSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues.map((i) => i.message).join(". "));
    }
    data = parsed.data;
  }

  try {
    const { assertFileCount } = await import("@/lib/files");
    assertFileCount(files.length);
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : "Too many files");
  }

  if (data.status === "SUBMITTED" && files.length === 0) {
    return jsonError("At least one supporting document is required for submission");
  }

  const year = new Date().getFullYear();
  const count = await prisma.proposal.count();
  const reference = `PR-${year}-${String(count + 1).padStart(4, "0")}`;

  const proposal = await prisma.proposal.create({
    data: {
      reference,
      title: data.title.trim() || "Untitled draft",
      abstract: data.abstract || "",
      thematicArea: data.thematicArea || "Translational & Clinical Research",
      studyType: data.studyType || "Interventional",
      objectives: data.objectives || "",
      methodology: data.methodology || "",
      outcomes: data.outcomes || "",
      duration: data.duration || "12 months",
      piName: data.piName.trim() || session!.user.name,
      piEmail: data.piEmail || session!.user.email,
      coInvestigators: data.coInvestigators,
      institution: data.institution || session!.user.institution || "",
      budgetTotal: data.budgetTotal || "0",
      budgetHeads: data.budgetHeads,
      budgetJustification: data.budgetJustification,
      iecStatus: data.iecStatus || "Pending",
      ctriNumber: data.ctriNumber,
      status: data.status as ProposalStatus,
      callId: data.callId || null,
      applicantId: session!.user.id,
      history: {
        create: {
          status: data.status,
          byUser: session!.user.name,
          note:
            data.status === "DRAFT"
              ? "Saved as draft"
              : "Submitted for administrative screening",
        },
      },
    },
  });

  for (const file of files) {
    try {
      const saved = await saveUploadedFile(file);
      await prisma.attachment.create({
        data: {
          proposalId: proposal.id,
          ...saved,
        },
      });
    } catch (err) {
      return jsonError(err instanceof Error ? err.message : "Upload failed");
    }
  }

  await writeAudit({
    userId: session!.user.id,
    action: data.status === "DRAFT" ? "PROPOSAL_DRAFT" : "PROPOSAL_SUBMIT",
    entityType: "Proposal",
    entityId: proposal.id,
    details: reference,
  });

  if (data.status === "SUBMITTED") {
    const admins = await prisma.user.findMany({ where: { role: "ADMIN", active: true } });
    await Promise.all(
      admins.map((a) =>
        notifyUser(
          a.id,
          "New proposal submitted",
          `${reference}: ${proposal.title}`
        )
      )
    );
  }

  const full = await prisma.proposal.findUnique({
    where: { id: proposal.id },
    include: { attachments: true, history: true },
  });
  return jsonOk({ proposal: full }, 201);
}
