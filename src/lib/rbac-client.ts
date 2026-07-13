import type { Role } from "@/lib/rbac";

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
    .map((w) => (w ? w.charAt(0) + w.slice(1).toLowerCase() : w))
    .join(" ");
}

export const APPLICANT_ROLES = [
  "INVESTIGATOR",
  "SPONSOR",
  "CRO",
  "SMO",
  "INSTITUTION",
] as const;

export function isApplicantRole(role?: string | null): boolean {
  return !!role && (APPLICANT_ROLES as readonly string[]).includes(role);
}

export const ROLE_DESCRIPTIONS: Record<string, string> = {
  INVESTIGATOR:
    "Submit and manage research proposals, respond to CTRU queries, track status, and update EOI profile.",
  SPONSOR:
    "Submit sponsored research proposals, track applications, respond to queries, and manage EOI enrollment.",
  ADMIN:
    "Full portal control - screen proposals, raise queries, assign reviewers, manage EOI/directory, registry, grievances, and reports.",
  REVIEWER:
    "Accept review assignments, declare conflict of interest, score proposals, and submit scientific recommendations.",
  COMMITTEE:
    "Review proposals with reviewer inputs; recommend approve, revise, seek clarification, or reject.",
  AUTHORITY:
    "Record the final approval or rejection decision and trigger sanction / notification stage.",
};
