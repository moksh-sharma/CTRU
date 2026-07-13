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
  status: string;
  score?: number | null;
  recommendation?: string | null;
};

export default function CommitteeDashboard() {
  const { data: session } = useSession();
  const { proposals, refresh } = useData();
  const [error, setError] = useState("");
  const [queryText, setQueryText] = useState<Record<string, string>>({});

  const queue = useMemo(
    () =>
      (proposals as Proposal[]).filter((p) => p.status === "COMMITTEE_REVIEW"),
    [proposals]
  );

  if (!session?.user || session.user.role !== "COMMITTEE") {
    return (
      <PageShell title="CTRU Committee">
        <p className="text-muted">
          <Link href="/login" className="text-teal underline">
            Login as Committee Member
          </Link>
        </p>
      </PageShell>
    );
  }

  async function act(id: string, status: string, note?: string) {
    try {
      setError("");
      await api(`/api/proposals/${id}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, note }),
      });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    }
  }

  async function raiseQuery(id: string) {
    if (!queryText[id]?.trim()) return;
    try {
      setError("");
      await api("/api/queries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposalId: id, question: queryText[id] }),
      });
      setQueryText((t) => ({ ...t, [id]: "" }));
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Query failed");
    }
  }

  return (
    <PageShell
      title="Committee Review"
      subtitle="Recommend approve, revise, seek clarification, or reject."
    >
      {error && <p className="mb-3 text-sm text-danger">{error}</p>}
      <div className="space-y-4">
        {queue.map((p) => (
          <div key={p.id} className="rounded-xl border border-line bg-white p-5">
            <div className="card-row">
              <div className="card-row-main">
                <div className="text-xs text-muted">{p.reference}</div>
                <h2 className="font-display text-xl text-navy">{p.title}</h2>
                <p className="mt-1 text-sm text-muted">
                  Reviewer score: {p.score ?? "-"} · {p.recommendation ?? "-"}
                </p>
              </div>
              <StatusBadge status={p.status} />
            </div>
            <div className="action-row mt-4">
              <button
                type="button"
                className="btn-teal"
                onClick={() =>
                  void act(
                    p.id,
                    "PENDING_FINAL_DECISION",
                    "Committee recommends approval"
                  )
                }
              >
                Recommend Approve
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => void act(p.id, "REVISION_REQUIRED")}
              >
                Recommend Revisions
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => void act(p.id, "REJECTED", "Committee reject")}
              >
                Reject
              </button>
            </div>
            <div className="action-row mt-3">
              <input
                className="w-full min-w-0 flex-1 rounded border border-line px-2 py-1.5 text-sm sm:min-w-[12rem]"
                placeholder="Seek clarification…"
                value={queryText[p.id] ?? ""}
                onChange={(e) =>
                  setQueryText((t) => ({ ...t, [p.id]: e.target.value }))
                }
              />
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => void raiseQuery(p.id)}
              >
                Raise Clarification
              </button>
            </div>
          </div>
        ))}
        {queue.length === 0 && (
          <p className="text-sm text-muted">No proposals in committee review.</p>
        )}
      </div>
    </PageShell>
  );
}
