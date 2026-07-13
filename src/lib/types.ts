export type Role =
  | "public"
  | "investigator"
  | "sponsor"
  | "cro"
  | "smo"
  | "institution"
  | "admin"
  | "reviewer"
  | "committee"
  | "authority";

export type ProposalStatus =
  | "Draft"
  | "Submitted"
  | "Under Review"
  | "Query Raised"
  | "Response Submitted"
  | "Under Scientific Review"
  | "Committee Review"
  | "Approved"
  | "Revision Required"
  | "Rejected"
  | "Published"
  | "Sanctioned"
  | "Active";

export type CallStatus = "Open" | "Upcoming" | "Closed";

/** Client-side staged upload (data URL) before multipart POST to API. */
export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  dataUrl: string;
  uploadedAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  institution?: string;
  designation?: string;
}

export interface CallForProposal {
  id: string;
  title: string;
  openDate: string;
  closeDate: string;
  status: CallStatus;
  thematicArea: string;
}

export interface Announcement {
  id: string;
  text: string;
  date: string;
}

export interface Proposal {
  id: string;
  title: string;
  abstract: string;
  thematicArea: string;
  studyType: string;
  objectives: string;
  methodology: string;
  outcomes: string;
  duration: string;
  piName: string;
  piEmail: string;
  coInvestigators: string;
  institution: string;
  budgetTotal: string;
  budgetHeads: string;
  budgetJustification: string;
  iecStatus: string;
  ctriNumber: string;
  status: ProposalStatus;
  applicantId: string;
  callId: string;
  createdAt: string;
  updatedAt: string;
  history: { at: string; status: string; by: string; note?: string }[];
  reviewerId?: string;
  score?: number;
  recommendation?: string;
}

export interface Query {
  id: string;
  proposalId: string;
  raisedBy: string;
  role: string;
  question: string;
  response?: string;
  status: "Pending" | "Responded";
  createdAt: string;
}

export interface EOIProfile {
  id: string;
  category: "PI" | "Institution" | "Sponsor" | "CRO" | "SMO" | "Laboratory";
  name: string;
  district: string;
  therapeuticArea: string;
  accreditation: string;
  experience: string;
  status: "Pending" | "Approved" | "Query" | "Rejected";
  contact: string;
}

export interface TrialRecord {
  id: string;
  ctriNumber: string;
  title: string;
  pi: string;
  sponsor: string;
  site: string;
  district: string;
  phase: string;
  therapeuticArea: string;
  status: "Ongoing" | "Completed" | "Terminated" | "On Hold";
  recruitment: string;
  startDate: string;
  endDate: string;
  synopsis: string;
}

export interface Grievance {
  id: string;
  ref: string;
  subject: string;
  description: string;
  status: "Open" | "In Progress" | "Closed";
  applicantId: string;
  createdAt: string;
}
