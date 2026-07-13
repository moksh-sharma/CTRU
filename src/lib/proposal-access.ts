import type { Role } from "./rbac";
import { APPLICANT_ROLES } from "./rbac";

export type ProposalAccessFields = {
  applicantId: string;
  reviewerId?: string | null;
  status: string;
};

export type ProposalSubmitFields = {
  title: string;
  abstract: string;
  objectives: string;
  methodology: string;
  outcomes: string;
  institution: string;
  budgetTotal: string;
  piName: string;
  piEmail: string;
};

/** Whether the session user may view/download this proposal (and its files). */
export function canViewProposal(
  user: { id: string; role: Role | string },
  proposal: ProposalAccessFields
): boolean {
  if (proposal.applicantId === user.id) return true;

  switch (user.role) {
    case "ADMIN":
      return true;
    case "REVIEWER":
      if (proposal.reviewerId === user.id) return true;
      return (
        proposal.status === "UNDER_SCIENTIFIC_REVIEW" && !proposal.reviewerId
      );
    case "COMMITTEE":
      return proposal.status === "COMMITTEE_REVIEW";
    case "AUTHORITY":
      return [
        "PENDING_FINAL_DECISION",
        "REVISION_REQUIRED",
        "APPROVED",
      ].includes(proposal.status);
    default:
      return false;
  }
}

export function isApplicantRole(role: Role | string): boolean {
  return APPLICANT_ROLES.includes(role as Role);
}

/** Server-side completeness check before DRAFT/REVISION → SUBMITTED. */
export function submissionBlockers(
  proposal: ProposalSubmitFields,
  attachmentCount: number
): string | null {
  const need = (v: string, min: number, label: string) => {
    if (String(v ?? "").trim().length < min) {
      return `${label} is required for submission`;
    }
    return null;
  };

  return (
    need(proposal.title, 5, "Title") ||
    need(proposal.abstract, 20, "Abstract") ||
    need(proposal.objectives, 2, "Objectives") ||
    need(proposal.methodology, 2, "Methodology") ||
    need(proposal.outcomes, 2, "Outcomes") ||
    need(proposal.institution, 2, "Institution") ||
    need(proposal.budgetTotal, 1, "Budget") ||
    need(proposal.piName, 2, "PI name") ||
    (!proposal.piEmail?.includes("@")
      ? "Valid PI email is required for submission"
      : null) ||
    (attachmentCount < 1
      ? "At least one supporting document is required for submission"
      : null)
  );
}
