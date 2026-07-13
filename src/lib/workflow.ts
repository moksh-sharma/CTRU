import type { ProposalStatus, Role } from "./rbac";

/** Allowed status transitions by actor role (Phase I workflow engine). */
export const TRANSITIONS: Partial<
  Record<ProposalStatus, Partial<Record<Role, ProposalStatus[]>>>
> = {
  DRAFT: {
    INVESTIGATOR: ["SUBMITTED"],
    SPONSOR: ["SUBMITTED"],
    CRO: ["SUBMITTED"],
    SMO: ["SUBMITTED"],
    INSTITUTION: ["SUBMITTED"],
  },
  SUBMITTED: {
    ADMIN: ["UNDER_REVIEW", "QUERY_RAISED", "REJECTED", "UNDER_SCIENTIFIC_REVIEW"],
  },
  UNDER_REVIEW: {
    ADMIN: ["QUERY_RAISED", "UNDER_SCIENTIFIC_REVIEW", "REJECTED"],
  },
  QUERY_RAISED: {
    // Applicants must respond via PATCH /api/queries (updates Query + status)
  },
  RESPONSE_SUBMITTED: {
    ADMIN: ["UNDER_REVIEW", "UNDER_SCIENTIFIC_REVIEW", "QUERY_RAISED", "REJECTED"],
  },
  UNDER_SCIENTIFIC_REVIEW: {
    REVIEWER: ["COMMITTEE_REVIEW", "QUERY_RAISED"],
    ADMIN: ["COMMITTEE_REVIEW", "QUERY_RAISED"],
  },
  COMMITTEE_REVIEW: {
    COMMITTEE: ["PENDING_FINAL_DECISION", "REVISION_REQUIRED", "REJECTED", "QUERY_RAISED"],
  },
  PENDING_FINAL_DECISION: {
    AUTHORITY: ["APPROVED", "REVISION_REQUIRED", "REJECTED"],
  },
  REVISION_REQUIRED: {
    INVESTIGATOR: ["SUBMITTED"],
    SPONSOR: ["SUBMITTED"],
    CRO: ["SUBMITTED"],
    SMO: ["SUBMITTED"],
    INSTITUTION: ["SUBMITTED"],
    AUTHORITY: ["APPROVED", "REJECTED"],
  },
  APPROVED: {
    ADMIN: ["SANCTIONED", "PUBLISHED"],
    AUTHORITY: ["SANCTIONED"],
  },
  SANCTIONED: {
    ADMIN: ["ACTIVE", "PUBLISHED"],
  },
  ACTIVE: {
    ADMIN: ["COMPLETED", "CLOSED"],
  },
  PUBLISHED: {
    ADMIN: ["SANCTIONED", "ACTIVE"],
  },
};

export function canTransition(
  from: ProposalStatus | string,
  to: ProposalStatus | string,
  role: Role | string
): boolean {
  const allowed = TRANSITIONS[from as ProposalStatus]?.[role as Role] ?? [];
  return allowed.includes(to as ProposalStatus);
}
