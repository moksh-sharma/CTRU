"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { PageShell, StatusBadge } from "@/components/shell";
import { api, useData } from "@/lib/data-context";

type Proposal = {
  id: string;
  reference: string;
  title: string;
  status: string;
  piName: string;
  institution: string;
  score?: number | null;
  recommendation?: string | null;
};

type EOI = {
  id: string;
  category: string;
  name: string;
  district: string;
  therapeuticArea: string;
  status: string;
};

type Trial = {
  id: string;
  registryId: string;
  title: string;
  district: string;
  phase: string;
  status: string;
};

type Grievance = {
  id: string;
  reference: string;
  subject: string;
  description: string;
  status: string;
};

export default function AdminDashboard() {
  const { data: session } = useSession();
  const { proposals, eoi, trials, grievances, auditLogs, users, refresh, loading } =
    useData();
  const [tab, setTab] = useState<
    "pipeline" | "eoi" | "registry" | "grievance" | "audit"
  >("pipeline");
  const [queryText, setQueryText] = useState<Record<string, string>>({});
  const [reviewerPick, setReviewerPick] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  const reviewers = (users as { id: string; name: string; role: string; email: string }[]).filter(
    (u) => u.role === "REVIEWER"
  );

  if (!session?.user || session.user.role !== "ADMIN") {
    return (
      <PageShell title="CTRU Administrator">
        <p className="text-muted">
          <Link href="/login" className="text-teal underline">
            Login as CTRU Administrator
          </Link>
        </p>
      </PageShell>
    );
  }

  async function transition(
    id: string,
    status: string,
    extra?: Record<string, unknown>
  ) {
    setError("");
    try {
      await api(`/api/proposals/${id}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, ...extra }),
      });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    }
  }

  const list = proposals as Proposal[];

  return (
    <PageShell
      title="Administrator Dashboard"
      subtitle="Phase I operations - screening, assignment, EOI, registry, grievances, audit."
    >
      {loading && <p className="mb-3 text-sm text-muted">Loading…</p>}
      {error && <p className="mb-3 text-sm text-danger">{error}</p>}

      <div className="mb-6 flex flex-wrap gap-2">
        {(
          [
            ["pipeline", "Proposal Pipeline"],
            ["eoi", "EOI Review"],
            ["registry", "Trials Registry"],
            ["grievance", "Grievances"],
            ["audit", "Audit Trail"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`rounded-full px-3 py-1.5 text-sm ${
              tab === k ? "bg-navy !text-white" : "border border-line bg-white"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "pipeline" && (
        <div className="space-y-4">
          {list.map((p) => (
            <div key={p.id} className="rounded-xl border border-line bg-white p-4">
              <div className="card-row">
                <div className="card-row-main">
                  <div className="text-xs text-muted">{p.reference}</div>
                  <div className="font-medium text-navy">{p.title}</div>
                  <div className="text-xs text-muted">
                    {p.piName} · {p.institution}
                  </div>
                </div>
                <StatusBadge status={p.status} />
              </div>
              <div className="action-row mt-3">
                {["SUBMITTED", "RESPONSE_SUBMITTED"].includes(p.status) && (
                  <>
                    <button
                      type="button"
                      className="btn-teal btn-sm"
                      onClick={() =>
                        void transition(p.id, "UNDER_REVIEW", {
                          note: "Eligible for review",
                        })
                      }
                    >
                      Mark Eligible
                    </button>
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={() =>
                        void transition(p.id, "UNDER_SCIENTIFIC_REVIEW", {
                          note: "Assigned reviewer",
                          reviewerId: reviewerPick[p.id] || undefined,
                        })
                      }
                    >
                      Assign Reviewer
                    </button>
                    {reviewers.length > 0 && (
                      <select
                        className="max-w-full rounded border border-line px-2 py-1.5 text-xs"
                        value={reviewerPick[p.id] ?? ""}
                        onChange={(e) =>
                          setReviewerPick((r) => ({
                            ...r,
                            [p.id]: e.target.value,
                          }))
                        }
                      >
                        <option value="">Auto-assign first reviewer</option>
                        {reviewers.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      onClick={() =>
                        void transition(p.id, "REJECTED", {
                          note: "Rejected at screening",
                        })
                      }
                    >
                      Reject
                    </button>
                  </>
                )}
                {p.status === "UNDER_REVIEW" && (
                  <>
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={() =>
                        void transition(p.id, "UNDER_SCIENTIFIC_REVIEW", {
                          reviewerId: reviewerPick[p.id] || undefined,
                        })
                      }
                    >
                      Forward to Scientific Review
                    </button>
                    {reviewers.length > 0 && (
                      <select
                        className="max-w-full rounded border border-line px-2 py-1.5 text-xs"
                        value={reviewerPick[p.id] ?? ""}
                        onChange={(e) =>
                          setReviewerPick((r) => ({
                            ...r,
                            [p.id]: e.target.value,
                          }))
                        }
                      >
                        <option value="">Auto-assign first reviewer</option>
                        {reviewers.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </>
                )}
                {p.status === "APPROVED" && (
                  <>
                    <button
                      type="button"
                      className="btn-teal btn-sm"
                      onClick={() =>
                        void transition(p.id, "SANCTIONED", {
                          note: "Sanction letter generated",
                        })
                      }
                    >
                      Generate Sanction
                    </button>
                    <button
                      type="button"
                      className="btn-gold btn-sm"
                      onClick={() =>
                        void transition(p.id, "PUBLISHED", {
                          publishRegistry: true,
                          note: "Published to registry",
                        })
                      }
                    >
                      Publish to Registry
                    </button>
                  </>
                )}
              </div>
              <div className="action-row mt-3">
                <input
                  className="w-full min-w-0 flex-1 rounded border border-line px-2 py-1.5 text-xs sm:min-w-[12rem]"
                  placeholder="Raise query…"
                  value={queryText[p.id] ?? ""}
                  onChange={(e) =>
                    setQueryText((t) => ({ ...t, [p.id]: e.target.value }))
                  }
                />
                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  onClick={async () => {
                    if (!queryText[p.id]?.trim()) return;
                    setError("");
                    try {
                      await api("/api/queries", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          proposalId: p.id,
                          question: queryText[p.id],
                        }),
                      });
                      setQueryText((t) => ({ ...t, [p.id]: "" }));
                      await refresh();
                    } catch (err) {
                      setError(
                        err instanceof Error ? err.message : "Query failed"
                      );
                    }
                  }}
                >
                  Raise Query
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "eoi" && (
        <div className="space-y-3">
          {(eoi as EOI[]).map((e) => (
            <div
              key={e.id}
              className="card-row rounded-xl border border-line bg-white p-4"
            >
              <div className="card-row-main">
                <div className="font-medium text-navy">
                  [{e.category}] {e.name}
                </div>
                <div className="text-xs text-muted">
                  {e.district} · {e.therapeuticArea}
                </div>
              </div>
              <div className="action-row">
                <StatusBadge status={e.status} />
                {e.status === "PENDING" && (
                  <>
                    <button
                      type="button"
                      className="btn-teal btn-sm"
                      onClick={async () => {
                        await api("/api/eoi", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: e.id, status: "APPROVED" }),
                        });
                        await refresh();
                      }}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      onClick={async () => {
                        await api("/api/eoi", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: e.id, status: "REJECTED" }),
                        });
                        await refresh();
                      }}
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "registry" && (
        <div className="overflow-x-auto rounded-xl border border-line bg-white">
          <table className="data-table min-w-[40rem] text-left text-sm">
            <thead className="bg-sand text-xs uppercase text-muted">
              <tr>
                <th className="w-[7rem]">ID</th>
                <th>Title</th>
                <th className="w-[8rem]">District</th>
                <th className="w-[6rem]">Phase</th>
                <th className="w-[7.5rem]">Status</th>
              </tr>
            </thead>
            <tbody>
              {(trials as Trial[]).map((t) => (
                <tr key={t.id} className="border-t border-line">
                  <td className="whitespace-nowrap">{t.registryId}</td>
                  <td className="cell-clip" title={t.title}>
                    {t.title}
                  </td>
                  <td>{t.district}</td>
                  <td>{t.phase}</td>
                  <td>
                    <StatusBadge status={t.status} />
                  </td>
                </tr>
              ))}
              {(trials as Trial[]).length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-muted">
                    No trials in the registry yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === "grievance" && (
        <div className="space-y-3">
          {(grievances as Grievance[]).map((g) => (
            <div
              key={g.id}
              className="card-row rounded-xl border border-line bg-white p-4"
            >
              <div className="card-row-main">
                <div className="text-xs text-muted">{g.reference}</div>
                <div className="font-medium">{g.subject}</div>
                <div className="text-sm text-muted">{g.description}</div>
              </div>
              <div className="action-row">
                <StatusBadge status={g.status} />
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={async () => {
                    await api("/api/grievances", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ id: g.id, status: "IN_PROGRESS" }),
                    });
                    await refresh();
                  }}
                >
                  In Progress
                </button>
                <button
                  type="button"
                  className="btn-teal btn-sm"
                  onClick={async () => {
                    await api("/api/grievances", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ id: g.id, status: "CLOSED" }),
                    });
                    await refresh();
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "audit" && (
        <div className="space-y-2">
          {(auditLogs as { id: string; action: string; entityType: string; details?: string; createdAt: string; user?: { name: string } }[]).map(
            (log) => (
              <div
                key={log.id}
                className="rounded-lg border border-line bg-white px-3 py-2 text-sm"
              >
                <span className="font-medium text-navy">{log.action}</span>{" "}
                <span className="text-muted">
                  · {log.entityType} · {log.user?.name ?? "system"} ·{" "}
                  {String(log.createdAt).slice(0, 19)}
                </span>
                {log.details && (
                  <div className="text-xs text-muted">{log.details}</div>
                )}
              </div>
            )
          )}
        </div>
      )}
    </PageShell>
  );
}
