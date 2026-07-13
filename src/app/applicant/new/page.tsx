"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { PageShell } from "@/components/shell";
import { FileUpload } from "@/components/file-upload";
import { api, useData } from "@/lib/data-context";
import type { UploadedFile } from "@/lib/types";
import { isApplicantRole, dashboardPath } from "@/lib/rbac-client";

const STEPS = [
  "Project Information",
  "Team & Institution",
  "Budget Details",
  "Ethics & Regulatory",
  "Supporting Documents",
];

type Call = { id: string; title: string; status: string };
type FormState = {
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
  callId: string;
};
type FieldErrors = Partial<Record<keyof FormState | "attachments", string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateStep(
  step: number,
  form: FormState,
  attachments: UploadedFile[]
): FieldErrors {
  const errors: FieldErrors = {};
  const need = (
    key: keyof FormState,
    min: number,
    label: string,
    extra?: (v: string) => string | undefined
  ) => {
    const v = form[key].trim();
    if (v.length < min) {
      errors[key] =
        min <= 1
          ? `${label} is required`
          : `${label} must be at least ${min} characters`;
      return;
    }
    const extraErr = extra?.(v);
    if (extraErr) errors[key] = extraErr;
  };

  if (step === 0) {
    need("callId", 1, "Call for proposals");
    need("title", 5, "Project title");
    need("abstract", 20, "Abstract");
    need("thematicArea", 2, "Thematic area");
    need("studyType", 2, "Type of study");
    need("objectives", 2, "Objectives");
    need("methodology", 2, "Methodology");
    need("outcomes", 2, "Expected outcomes");
    need("duration", 1, "Proposed duration");
  }
  if (step === 1) {
    need("piName", 2, "Principal Investigator");
    need("piEmail", 1, "PI email", (v) =>
      EMAIL_RE.test(v) ? undefined : "Enter a valid email address"
    );
    need("institution", 2, "Institutional affiliation");
  }
  if (step === 2) {
    need("budgetTotal", 1, "Total funding", (v) => {
      const n = Number(String(v).replace(/[,₹\s]/g, ""));
      if (!Number.isFinite(n) || n <= 0) {
        return "Enter a valid amount greater than 0";
      }
      return undefined;
    });
    need("budgetHeads", 2, "Budget heads");
    need("budgetJustification", 2, "Budget justification");
  }
  if (step === 3) {
    need("iecStatus", 1, "IEC approval status");
  }
  if (step === 4) {
    if (attachments.length === 0) {
      errors.attachments = "Upload at least one supporting document";
    }
  }
  return errors;
}

function firstErrorMessage(errors: FieldErrors): string {
  const first = Object.values(errors).find(Boolean);
  return first || "Please fix the highlighted fields";
}

function parseApiError(raw: string): string {
  try {
    const parsed = JSON.parse(raw) as
      | { message?: string; path?: string[] }[]
      | { error?: string };
    if (Array.isArray(parsed)) {
      return parsed
        .map((e) => e.message)
        .filter(Boolean)
        .join(". ");
    }
  } catch {
    /* plain string */
  }
  return raw;
}

export default function NewProposalPage() {
  const { data: session } = useSession();
  const { calls, refresh } = useData();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [attachments, setAttachments] = useState<UploadedFile[]>([]);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [maxReached, setMaxReached] = useState(0);
  const [form, setForm] = useState<FormState>({
    title: "",
    abstract: "",
    thematicArea: "Translational & Clinical Research",
    studyType: "Interventional",
    objectives: "",
    methodology: "",
    outcomes: "",
    duration: "12 months",
    piName: "",
    piEmail: "",
    coInvestigators: "",
    institution: "",
    budgetTotal: "",
    budgetHeads:
      "Manpower, Equipment, Consumables, Travel, Contingency, Overhead",
    budgetJustification: "",
    iecStatus: "Pending",
    ctriNumber: "",
    callId: "",
  });

  useEffect(() => {
    if (session?.user) {
      setForm((f) => ({
        ...f,
        piName: session.user.name || f.piName,
        piEmail: session.user.email || f.piEmail,
        institution: session.user.institution || f.institution,
      }));
    }
  }, [session]);

  useEffect(() => {
    const open = (calls as Call[]).find((c) => c.status === "OPEN");
    if (open && !form.callId) setForm((f) => ({ ...f, callId: open.id }));
  }, [calls, form.callId]);

  if (!session?.user) {
    return (
      <PageShell title="New Proposal">
        <p className="text-muted">Please login as an applicant first.</p>
      </PageShell>
    );
  }

  if (!isApplicantRole(session.user.role)) {
    return (
      <PageShell title="New Proposal">
        <p className="text-muted">
          Only applicants can submit proposals.{" "}
          <Link
            href={dashboardPath(session.user.role)}
            className="text-teal underline"
          >
            Go to your dashboard
          </Link>
        </p>
      </PageShell>
    );
  }

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setError("");
  }

  function goToStep(target: number) {
    if (target === step) return;
    if (target < step) {
      setError("");
      setFieldErrors({});
      setStep(target);
      return;
    }
    // Moving forward: validate every step up to target - 1
    for (let s = step; s < target; s++) {
      const errs = validateStep(s, form, attachments);
      if (Object.keys(errs).length > 0) {
        setFieldErrors(errs);
        setError(firstErrorMessage(errs));
        setStep(s);
        return;
      }
    }
    setFieldErrors({});
    setError("");
    setStep(target);
    setMaxReached((m) => Math.max(m, target));
  }

  function goNext() {
    const errs = validateStep(step, form, attachments);
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setError(firstErrorMessage(errs));
      return;
    }
    setFieldErrors({});
    setError("");
    const next = step + 1;
    setStep(next);
    setMaxReached((m) => Math.max(m, next));
  }

  async function save(status: "DRAFT" | "SUBMITTED") {
    setError("");
    if (status === "DRAFT") {
      if (!form.title.trim()) {
        setFieldErrors({ title: "Project title is required to save a draft" });
        setError("Enter at least a project title to save a draft.");
        setStep(0);
        return;
      }
    } else {
      for (let s = 0; s < STEPS.length; s++) {
        const errs = validateStep(s, form, attachments);
        if (Object.keys(errs).length > 0) {
          setFieldErrors(errs);
          setError(firstErrorMessage(errs));
          setStep(s);
          return;
        }
      }
    }

    const payload = { ...form, status };
    const body = new FormData();
    body.set("payload", JSON.stringify(payload));
    for (const f of attachments) {
      const blob = await (await fetch(f.dataUrl)).blob();
      body.append("files", new File([blob], f.name, { type: f.type }));
    }

    try {
      const res = await api<{ proposal: { id: string } }>("/api/proposals", {
        method: "POST",
        body,
      });
      await refresh();
      if (status === "SUBMITTED") {
        router.push(`/applicant/proposals/${res.proposal.id}`);
      } else {
        router.push("/applicant");
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Save failed";
      setError(parseApiError(raw));
    }
  }

  return (
    <PageShell
      title="Proposal Submission Wizard"
      subtitle="Complete each step before continuing. Required fields are marked with *."
    >
      <div className="mb-6 overflow-x-auto">
        <div className="flex min-w-max gap-2 md:min-w-0 md:flex-wrap">
          {STEPS.map((s, i) => {
            const locked = i > maxReached && i > step;
            return (
              <button
                key={s}
                type="button"
                onClick={() => goToStep(i)}
                disabled={locked}
                className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-left text-xs font-medium ${
                  i === step
                    ? "bg-navy !text-white"
                    : i < step || i <= maxReached
                      ? "bg-teal/15 text-teal"
                      : "border border-line bg-white text-muted opacity-60"
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    i === step
                      ? "bg-white/20 !text-white"
                      : "bg-white text-navy"
                  }`}
                >
                  {i + 1}
                </span>
                <span className="max-w-[9rem] sm:max-w-none">{s}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-sm text-muted md:hidden">
          Step {step + 1} of {STEPS.length}: {STEPS[step]}
        </p>
      </div>

      <div className="rounded-xl border border-line bg-white p-4 sm:p-6">
        {step === 0 && (
          <div className="form-grid form-grid-2">
            <label className="form-span-2 block text-sm">
              Call for proposals *
              <select
                className={`mt-1 w-full rounded-lg border px-3 py-2 ${
                  fieldErrors.callId ? "border-danger" : "border-line"
                }`}
                value={form.callId}
                onChange={(e) => set("callId", e.target.value)}
              >
                <option value="">Select a call…</option>
                {(calls as Call[])
                  .filter((c) => c.status !== "CLOSED")
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
              </select>
              {fieldErrors.callId && (
                <span className="mt-1 block text-xs text-danger">
                  {fieldErrors.callId}
                </span>
              )}
            </label>
            <div className="form-span-2">
              <Field
                label="Project title"
                required
                value={form.title}
                error={fieldErrors.title}
                onChange={(v) => set("title", v)}
              />
            </div>
            <div className="form-span-2">
              <Field
                label="Abstract"
                required
                value={form.abstract}
                error={fieldErrors.abstract}
                onChange={(v) => set("abstract", v)}
                area
                hint="At least 20 characters"
              />
            </div>
            <Field
              label="Thematic area"
              required
              value={form.thematicArea}
              error={fieldErrors.thematicArea}
              onChange={(v) => set("thematicArea", v)}
            />
            <Field
              label="Type of study"
              required
              value={form.studyType}
              error={fieldErrors.studyType}
              onChange={(v) => set("studyType", v)}
            />
            <div className="form-span-2">
              <Field
                label="Objectives"
                required
                value={form.objectives}
                error={fieldErrors.objectives}
                onChange={(v) => set("objectives", v)}
                area
              />
            </div>
            <div className="form-span-2">
              <Field
                label="Methodology"
                required
                value={form.methodology}
                error={fieldErrors.methodology}
                onChange={(v) => set("methodology", v)}
                area
              />
            </div>
            <div className="form-span-2">
              <Field
                label="Expected outcomes"
                required
                value={form.outcomes}
                error={fieldErrors.outcomes}
                onChange={(v) => set("outcomes", v)}
                area
              />
            </div>
            <Field
              label="Proposed duration"
              required
              value={form.duration}
              error={fieldErrors.duration}
              onChange={(v) => set("duration", v)}
            />
          </div>
        )}
        {step === 1 && (
          <div className="form-grid form-grid-2">
            <Field
              label="Principal Investigator"
              required
              value={form.piName}
              error={fieldErrors.piName}
              onChange={(v) => set("piName", v)}
            />
            <Field
              label="PI email"
              required
              value={form.piEmail}
              error={fieldErrors.piEmail}
              onChange={(v) => set("piEmail", v)}
              type="email"
            />
            <div className="form-span-2">
              <Field
                label="Co-Investigators"
                value={form.coInvestigators}
                onChange={(v) => set("coInvestigators", v)}
                area
              />
            </div>
            <div className="form-span-2">
              <Field
                label="Institutional affiliation"
                required
                value={form.institution}
                error={fieldErrors.institution}
                onChange={(v) => set("institution", v)}
              />
            </div>
          </div>
        )}
        {step === 2 && (
          <div className="form-grid form-grid-2">
            <Field
              label="Total funding requested (INR)"
              required
              value={form.budgetTotal}
              error={fieldErrors.budgetTotal}
              onChange={(v) => set("budgetTotal", v)}
              hint="Numbers only, greater than 0"
            />
            <Field
              label="Budget heads"
              required
              value={form.budgetHeads}
              error={fieldErrors.budgetHeads}
              onChange={(v) => set("budgetHeads", v)}
            />
            <div className="form-span-2">
              <Field
                label="Budget justification"
                required
                value={form.budgetJustification}
                error={fieldErrors.budgetJustification}
                onChange={(v) => set("budgetJustification", v)}
                area
              />
            </div>
          </div>
        )}
        {step === 3 && (
          <div className="form-grid form-grid-2">
            <label className="block text-sm">
              IEC approval status *
              <select
                className={`mt-1 w-full rounded-lg border px-3 py-2 ${
                  fieldErrors.iecStatus ? "border-danger" : "border-line"
                }`}
                value={form.iecStatus}
                onChange={(e) => set("iecStatus", e.target.value)}
              >
                <option value="">Select…</option>
                <option>Pending</option>
                <option>Approved</option>
                <option>Not Applicable</option>
              </select>
              {fieldErrors.iecStatus && (
                <span className="mt-1 block text-xs text-danger">
                  {fieldErrors.iecStatus}
                </span>
              )}
            </label>
            <Field
              label="CTRI registration number"
              value={form.ctriNumber}
              onChange={(v) => set("ctriNumber", v)}
              hint="Optional if not yet registered"
            />
          </div>
        )}
        {step === 4 && (
          <div>
            <FileUpload
              files={attachments}
              onChange={(files) => {
                setAttachments(files);
                setFieldErrors((prev) => {
                  if (!prev.attachments) return prev;
                  const next = { ...prev };
                  delete next.attachments;
                  return next;
                });
                setError("");
              }}
              requiredHint="At least one document is required for submission."
            />
            {fieldErrors.attachments && (
              <p className="mt-2 text-sm text-danger">
                {fieldErrors.attachments}
              </p>
            )}
          </div>
        )}

        {error && (
          <p className="mt-4 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {step > 0 && (
            <button
              type="button"
              onClick={() => {
                setError("");
                setFieldErrors({});
                setStep((s) => s - 1);
              }}
              className="btn-ghost"
            >
              Back
            </button>
          )}
          <div className="ml-auto flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void save("DRAFT")}
              className="btn-ghost"
            >
              Save as Draft
            </button>
            {step < STEPS.length - 1 ? (
              <button type="button" onClick={goNext} className="btn-primary">
                Next
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void save("SUBMITTED")}
                className="btn-teal"
              >
                Submit Application
              </button>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  );
}

function Field({
  label,
  value,
  onChange,
  area,
  required,
  error,
  hint,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  area?: boolean;
  required?: boolean;
  error?: string;
  hint?: string;
  type?: string;
}) {
  const border = error ? "border-danger" : "border-line";
  return (
    <label className="block text-sm">
      {label}
      {required ? " *" : ""}
      {area ? (
        <textarea
          className={`mt-1 w-full rounded-lg border px-3 py-2 ${border}`}
          rows={3}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
        />
      ) : (
        <input
          type={type}
          className={`mt-1 w-full rounded-lg border px-3 py-2 ${border}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
        />
      )}
      {error ? (
        <span className="mt-1 block text-xs text-danger">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-muted">{hint}</span>
      ) : null}
    </label>
  );
}
