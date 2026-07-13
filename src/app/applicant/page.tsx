"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { PageShell, StatusBadge } from "@/components/shell";
import { api, useData } from "@/lib/data-context";
import { FileUpload } from "@/components/file-upload";
import { isApplicantRole, dashboardPath } from "@/lib/rbac-client";
import type { UploadedFile } from "@/lib/types";

type Proposal = {
  id: string;
  reference: string;
  title: string;
  status: string;
  updatedAt: string;
  attachments?: { id: string; fileName: string }[];
};

type QueryItem = {
  id: string;
  proposalId: string;
  question: string;
  status: string;
  createdAt: string;
  response?: string;
  proposal?: { reference: string };
  attachments?: { id: string; fileName: string }[];
};

type Grievance = {
  id: string;
  reference: string;
  subject: string;
  status: string;
};

export default function ApplicantDashboard() {
  const { data: session, status: authStatus } = useSession();
  const { proposals, queries, grievances, refresh, loading } = useData();
  const [response, setResponse] = useState<Record<string, string>>({});
  const [queryFiles, setQueryFiles] = useState<Record<string, UploadedFile[]>>({});
  const [grievance, setGrievance] = useState({ subject: "", description: "" });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const mine = proposals as Proposal[];
  const myQueries = queries as QueryItem[];
  const myGrievances = grievances as Grievance[];

  const sections = useMemo(() => {
    const drafts = mine.filter((p) => p.status === "DRAFT");
    const submitted = mine.filter((p) => p.status === "SUBMITTED");
    const underReview = mine.filter((p) =>
      [
        "UNDER_REVIEW",
        "UNDER_SCIENTIFIC_REVIEW",
        "COMMITTEE_REVIEW",
        "PENDING_FINAL_DECISION",
        "QUERY_RAISED",
        "RESPONSE_SUBMITTED",
        "REVISION_REQUIRED",
      ].includes(p.status)
    );
    const approved = mine.filter((p) =>
      ["APPROVED", "PUBLISHED", "SANCTIONED", "ACTIVE", "COMPLETED"].includes(
        p.status
      )
    );
    const rejected = mine.filter((p) => p.status === "REJECTED");
    return [
      { label: "Drafts", items: drafts },
      { label: "Submitted", items: submitted },
      { label: "In review", items: underReview },
      { label: "Approved", items: approved },
      { label: "Rejected", items: rejected },
    ];
  }, [mine]);

  if (authStatus === "loading") {
    return <PageShell title="Applicant Dashboard" subtitle="Loading…" />;
  }

  if (!session?.user) {
    return (
      <PageShell title="Applicant Dashboard">
        <p className="text-muted">
          Please{" "}
          <Link href="/login" className="text-teal underline">
            login
          </Link>{" "}
          as an applicant.
        </p>
      </PageShell>
    );
  }

  if (!isApplicantRole(session.user.role)) {
    return (
      <PageShell title="Applicant Dashboard">
        <p className="text-muted">
          This workspace is for applicants.{" "}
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

  async function submitQueryResponse(q: QueryItem) {
    if (!response[q.id]?.trim()) return;
    setError("");
    try {
      const form = new FormData();
      form.set("queryId", q.id);
      form.set("response", response[q.id]);
      for (const f of queryFiles[q.id] ?? []) {
        const blob = await (await fetch(f.dataUrl)).blob();
        form.append("files", new File([blob], f.name, { type: f.type }));
      }
      await api("/api/queries", { method: "PATCH", body: form });
      setMsg("Response submitted");
      setResponse((r) => ({ ...r, [q.id]: "" }));
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit response");
    }
  }

  async function resubmit(id: string) {
    setError("");
    try {
      await api(`/api/proposals/${id}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "SUBMITTED",
          note: "Resubmitted after revision",
        }),
      });
      setMsg("Proposal resubmitted");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Resubmit failed");
    }
  }

  return (
    <PageShell
      title="Applicant Dashboard"
      subtitle="Database-backed Phase I workspace - proposals, queries, grievances."
    >
      {loading && <p className="mb-4 text-sm text-muted">Loading…</p>}
      {msg && <p className="mb-4 text-sm text-ok">{msg}</p>}
      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      <div className="mb-6 flex flex-wrap gap-3">
        <Link href="/applicant/new" className="btn-teal">
          + New Proposal
        </Link>
        <Link href="/eoi" className="btn-ghost">
          EOI / Directory
        </Link>
      </div>

      <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
        {sections.map((s) => (
          <div key={s.label} className="rounded-xl border border-line bg-white p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted">
              {s.label}
            </div>
            <div className="mt-1 font-display text-2xl text-navy sm:text-3xl">
              {s.items.length}
            </div>
          </div>
        ))}
      </div>

      <section className="mt-8">
        <h2 className="font-display text-xl text-navy">My Applications</h2>
        <div className="mt-3 space-y-3">
          {mine.map((p) => (
            <div
              key={p.id}
              className="card-row rounded-xl border border-line bg-white p-4"
            >
              <div className="card-row-main">
                <div className="text-xs text-muted">{p.reference}</div>
                <div className="font-medium text-navy">{p.title}</div>
                <div className="mt-1 text-xs text-muted">
                  Updated {String(p.updatedAt).slice(0, 10)}
                  {p.attachments?.length
                    ? ` · ${p.attachments.length} file(s)`
                    : ""}
                </div>
              </div>
              <div className="action-row">
                <StatusBadge status={p.status} />
                {(p.status === "DRAFT" || p.status === "REVISION_REQUIRED") && (
                  <Link
                    href={`/applicant/proposals/${p.id}?edit=1`}
                    className="btn-ghost btn-sm"
                  >
                    Edit
                  </Link>
                )}
                {p.status === "REVISION_REQUIRED" && (
                  <button
                    type="button"
                    className="btn-teal btn-sm"
                    onClick={() => void resubmit(p.id)}
                  >
                    Resubmit
                  </button>
                )}
                <Link
                  href={`/applicant/proposals/${p.id}`}
                  className="btn-ghost btn-sm"
                >
                  Open
                </Link>
              </div>
            </div>
          ))}
          {mine.length === 0 && (
            <p className="text-sm text-muted">No applications yet.</p>
          )}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-xl text-navy">Queries</h2>
        <div className="mt-3 space-y-3">
          {myQueries.length === 0 && (
            <p className="text-sm text-muted">No queries on your proposals.</p>
          )}
          {myQueries.map((q) => (
            <div key={q.id} className="rounded-xl border border-line bg-white p-4">
              <div className="card-row">
                <span className="card-row-main text-xs text-muted">
                  {q.proposal?.reference ?? q.proposalId} ·{" "}
                  {String(q.createdAt).slice(0, 10)}
                </span>
                <StatusBadge status={q.status} />
              </div>
              <p className="mt-2 text-sm">{q.question}</p>
              {q.status === "PENDING" ? (
                <div className="mt-3 space-y-3">
                  <textarea
                    className="w-full rounded-lg border border-line px-3 py-2 text-sm"
                    rows={2}
                    value={response[q.id] ?? ""}
                    onChange={(e) =>
                      setResponse((r) => ({ ...r, [q.id]: e.target.value }))
                    }
                  />
                  <FileUpload
                    files={queryFiles[q.id] ?? []}
                    onChange={(files) =>
                      setQueryFiles((prev) => ({ ...prev, [q.id]: files }))
                    }
                    label="Attach supporting documents"
                  />
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => void submitQueryResponse(q)}
                  >
                    Submit Response
                  </button>
                </div>
              ) : (
                <p className="mt-2 text-sm text-ok">Response: {q.response}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8 rounded-xl border border-line bg-white p-5">
        <h2 className="font-display text-xl text-navy">Grievance Redressal</h2>
        <form
          className="mt-3 space-y-2"
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            try {
              await api("/api/grievances", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(grievance),
              });
              setGrievance({ subject: "", description: "" });
              setMsg("Grievance ticket raised");
              await refresh();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Failed to raise ticket");
            }
          }}
        >
          <input
            required
            placeholder="Subject"
            className="w-full rounded-lg border border-line px-3 py-2 text-sm"
            value={grievance.subject}
            onChange={(e) =>
              setGrievance((g) => ({ ...g, subject: e.target.value }))
            }
          />
          <textarea
            required
            placeholder="Description"
            rows={3}
            className="w-full rounded-lg border border-line px-3 py-2 text-sm"
            value={grievance.description}
            onChange={(e) =>
              setGrievance((g) => ({ ...g, description: e.target.value }))
            }
          />
          <button type="submit" className="btn-primary">
            Raise Ticket
          </button>
        </form>
        <ul className="mt-4 space-y-2 text-sm">
          {myGrievances.map((g) => (
            <li key={g.id} className="card-row border-t border-line pt-2">
              <span className="card-row-main min-w-0">
                {g.reference}: {g.subject}
              </span>
              <StatusBadge status={g.status} />
            </li>
          ))}
        </ul>
      </section>
    </PageShell>
  );
}
