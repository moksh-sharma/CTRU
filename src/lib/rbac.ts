export type Role =
  | "INVESTIGATOR"
  | "SPONSOR"
  | "CRO"
  | "SMO"
  | "INSTITUTION"
  | "ADMIN"
  | "REVIEWER"
  | "COMMITTEE"
  | "AUTHORITY";

export type ProposalStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "QUERY_RAISED"
  | "RESPONSE_SUBMITTED"
  | "UNDER_SCIENTIFIC_REVIEW"
  | "COMMITTEE_REVIEW"
  | "PENDING_FINAL_DECISION"
  | "APPROVED"
  | "REVISION_REQUIRED"
  | "REJECTED"
  | "PUBLISHED"
  | "SANCTIONED"
  | "ACTIVE"
  | "COMPLETED"
  | "CLOSED";

export async function writeAudit(input: {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string;
  details?: string;
  ipAddress?: string;
}) {
  const { prisma } = await import("./db");
  try {
    await prisma.auditLog.create({
      data: {
        userId: input.userId ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        details: input.details,
        ipAddress: input.ipAddress,
      },
    });
  } catch (err) {
    console.error("Audit log failed", err);
  }
}

export async function notifyUser(
  userId: string,
  title: string,
  message: string
) {
  const { prisma } = await import("./db");
  await prisma.notification.create({
    data: { userId, title, message },
  });
}

export const APPLICANT_ROLES: Role[] = [
  "INVESTIGATOR",
  "SPONSOR",
  "CRO",
  "SMO",
  "INSTITUTION",
];

export const INTERNAL_ROLES: Role[] = [
  "ADMIN",
  "REVIEWER",
  "COMMITTEE",
  "AUTHORITY",
];

export function dashboardPath(role: Role | string): string {
  switch (role) {
    case "ADMIN":
      return "/admin";
    case "REVIEWER":
      return "/reviewer";
    case "COMMITTEE":
      return "/committee";
    case "AUTHORITY":
      return "/authority";
    default:
      return "/applicant";
  }
}

export function roleLabel(role: Role | string): string {
  const map: Record<string, string> = {
    INVESTIGATOR: "Investigator / PI",
    SPONSOR: "Sponsor",
    CRO: "CRO",
    SMO: "SMO",
    INSTITUTION: "Institution Representative",
    ADMIN: "CTRU Administrator",
    REVIEWER: "Scientific Reviewer",
    COMMITTEE: "Committee Member",
    AUTHORITY: "Approving Authority",
  };
  return map[role] ?? role;
}

export function statusLabel(status: string): string {
  return status
    .split("_")
    .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
    .join(" ");
}
