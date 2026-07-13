"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { PageShell, StatusBadge } from "@/components/shell";
import { api, useData } from "@/lib/data-context";

type Proposal = {
  id: string;
  reference: string;
  title: string;
  abstract: string;
  status: string;
  score?: number | null;
  recommendation?: string | null;
};

type FieldErrors = {
  coi?: string;
  score?: string;
  recommendation?: string;
};

export default function ReviewerDashboard() {
  const { data: session } = useSession();
  const { proposals, refresh } = useData();
  const [score, setScore] = useState<Record<string, string>>({});
  const [rec, setRec] = useState<Record<string, string>>({});
  const [coi, setCoi] = useState<Record<string, boolean>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, FieldErrors>>(
    {}
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const assigned = useMemo(
    () =>
      (proposals as Proposal[]).filter((p) =>
        ["UNDER_SCIENTIFIC_REVIEW", "COMMITTEE_REVIEW"].includes(p.status)
      ),
    [proposals]
  );

  if (!session?.user || session.user.role !== "REVIEWER") {
    return (
      <PageShell title="Scientific Reviewer">
        <p className="text-muted">
          <Link href="/login" className="text-teal underline">
            Login as Scientific Reviewer
          </Link>
        </p>
      </PageShell>
    );
  }

  function validate(id: string): FieldErrors | null {
    const errs: FieldErrors = {};
    if (!coi[id]) {
      errs.coi = "Confirm the conflict-of-interest declaration to continue";
    }
    const raw = score[id] ?? "70";
    const n = Number(raw);
    if (raw.trim() === "" || Number.isNaN(n)) {
      errs.score = "Score is required";
    } else if (!Number.isInteger(n) || n < 0 || n > 100) {
      errs.score = "Score must be a whole number between 0 and 100";
    }
    const recommendation = (rec[id] ?? "").trim();
    if (!recommendation) {
      errs.recommendation = "Select a recommendation";
    }
    return Object.keys(errs).length ? errs : null;
  }

  async function submit(p: Proposal) {
    setError("");
    const errs = validate(p.id);
    if (errs) {
      setFieldErrors((f) => ({ ...f, [p.id]: errs }));
      setError(Object.values(errs)[0] || "Please complete the review form");
      return;
    }
    setFieldErrors((f) => ({ ...f, [p.id]: {} }));
    setBusy(p.id);
    try {
      const n = Number(score[p.id] ?? 70);
      await api(`/api/proposals/${p.id}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "COMMITTEE_REVIEW",
          score: n,
          recommendation: rec[p.id] ?? "Approve",
          note: `Score ${n}/100`,
        }),
      });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <PageShell
      title="Scientific Reviewer"
      subtitle="COI declaration → score → recommendation → forward to committee."
    >
      {error && (
        <p className="mb-3 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="space-y-4">
        {assigned.map((p) => {
          const errs = fieldErrors[p.id] ?? {};
          return (
            <div key={p.id} className="rounded-xl border border-line bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-muted">{p.reference}</div>
                  <h2 className="font-display text-xl text-navy">{p.title}</h2>
                  <p className="mt-1 line-clamp-3 text-sm text-muted">
                    {p.abstract}
                  </p>
                </div>
                <StatusBadge status={p.status} />
              </div>
              {p.status === "UNDER_SCIENTIFIC_REVIEW" && (
                <div className="mt-4 space-y-3 border-t border-line pt-4">
                  <label
                    className={`flex items-start gap-2 text-sm ${
                      errs.coi ? "text-danger" : ""
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      checked={!!coi[p.id]}
                      onChange={(e) => {
                        setCoi((c) => ({ ...c, [p.id]: e.target.checked }));
                        setFieldErrors((f) => ({
                          ...f,
                          [p.id]: { ...f[p.id], coi: undefined },
                        }));
                        setError("");
                      }}
                    />
                    <span>
                      I declare no conflict of interest for this assignment *
                      {errs.coi && (
                        <span className="mt-1 block text-xs text-danger">
                          {errs.coi}
                        </span>
                      )}
                    </span>
                  </label>
                  <div className="form-grid form-grid-2">
                    <label className="block text-sm">
                      Score (0-100) *
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={1}
                        className={`mt-1 w-full max-w-[8rem] rounded-lg border px-2 py-1.5 ${
                          errs.score ? "border-danger" : "border-line"
                        }`}
                        value={score[p.id] ?? "70"}
                        onChange={(e) => {
                          setScore((s) => ({ ...s, [p.id]: e.target.value }));
                          setFieldErrors((f) => ({
                            ...f,
                            [p.id]: { ...f[p.id], score: undefined },
                          }));
                          setError("");
                        }}
                      />
                      {errs.score && (
                        <span className="mt-1 block text-xs text-danger">
                          {errs.score}
                        </span>
                      )}
                    </label>
                    <label className="block text-sm">
                      Recommendation *
                      <select
                        className={`mt-1 w-full rounded-lg border px-2 py-1.5 ${
                          errs.recommendation ? "border-danger" : "border-line"
                        }`}
                        value={rec[p.id] ?? "Approve"}
                        onChange={(e) => {
                          setRec((r) => ({ ...r, [p.id]: e.target.value }));
                          setFieldErrors((f) => ({
                            ...f,
                            [p.id]: { ...f[p.id], recommendation: undefined },
                          }));
                          setError("");
                        }}
                      >
                        <option value="">Select…</option>
                        <option value="Approve">Approve</option>
                        <option value="Revise">Revise</option>
                        <option value="Reject">Reject</option>
                      </select>
                      {errs.recommendation && (
                        <span className="mt-1 block text-xs text-danger">
                          {errs.recommendation}
                        </span>
                      )}
                    </label>
                  </div>
                  <button
                    type="button"
                    className="btn-teal"
                    disabled={busy === p.id}
                    onClick={() => void submit(p)}
                  >
                    {busy === p.id ? (
                      "Submitting…"
                    ) : (
                      <>
                        <span className="sm:hidden">Submit &amp; Forward</span>
                        <span className="hidden sm:inline">
                          Submit Score &amp; Forward to Committee
                        </span>
                      </>
                    )}
                  </button>
                  {!coi[p.id] && (
                    <p className="text-xs text-muted">
                      Tick the COI declaration before submitting.
                    </p>
                  )}
                </div>
              )}
              {p.status === "COMMITTEE_REVIEW" && p.score != null && (
                <p className="mt-3 text-sm text-ok">
                  Forwarded to committee · score {p.score}/100 ·{" "}
                  {p.recommendation}
                </p>
              )}
            </div>
          );
        })}
        {assigned.length === 0 && (
          <p className="text-sm text-muted">No assignments yet.</p>
        )}
      </div>
    </PageShell>
  );
}
