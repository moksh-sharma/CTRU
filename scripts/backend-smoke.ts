import { canTransition } from "../src/lib/workflow";
import {
  canViewProposal,
  submissionBlockers,
} from "../src/lib/proposal-access";
import {
  resolveUploadPath,
  safeContentDisposition,
} from "../src/lib/files";

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(`FAIL: ${msg}`);
  console.log(`OK: ${msg}`);
}

assert(
  !canTransition("UNDER_SCIENTIFIC_REVIEW", "PUBLISHED", "REVIEWER"),
  "reviewer cannot jump to PUBLISHED"
);
assert(
  canTransition("APPROVED", "PUBLISHED", "ADMIN"),
  "admin can publish from APPROVED"
);
assert(
  !canTransition("QUERY_RAISED", "RESPONSE_SUBMITTED", "INVESTIGATOR"),
  "applicant cannot skip query PATCH via transition"
);
assert(
  !canViewProposal(
    { id: "r1", role: "REVIEWER" },
    { applicantId: "a1", reviewerId: null, status: "DRAFT" }
  ),
  "reviewer cannot view unrelated draft"
);
assert(
  canViewProposal(
    { id: "a1", role: "INVESTIGATOR" },
    { applicantId: "a1", reviewerId: null, status: "DRAFT" }
  ),
  "owner can view own draft"
);
assert(
  !!submissionBlockers(
    {
      title: "Hi",
      abstract: "short",
      objectives: "",
      methodology: "",
      outcomes: "",
      institution: "",
      budgetTotal: "",
      piName: "",
      piEmail: "",
    },
    0
  ),
  "incomplete submit blocked"
);
assert(resolveUploadPath("../secrets.txt") === null, "path traversal blocked");
assert(!!resolveUploadPath("abc-file.pdf"), "normal upload path ok");
const disp = safeContentDisposition('resume"evil\r\nX:1.pdf');
assert(!disp.includes("\r") && !disp.includes("\n"), "disposition sanitized");

console.log("\nAll backend helper checks passed.");
