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
  budgetTotal: string;
  score?: number | null;
};

export default function AuthorityDashboard() {
  const { data: session } = useSession();
  const { proposals, refresh } = useData();
  const [error, setError] = useState("");

  const queue = useMemo(
    () =>
      (proposals as Proposal[]).filter((p) =>
        ["PENDING_FINAL_DECISION", "REVISION_REQUIRED"].includes(p.status)
      ),
    [proposals]
  );

  if (!session?.user || session.user.role !== "AUTHORITY") {
    return (
      <PageShell title="Approving Authority">
        <p className="text-muted">
          <Link href="/login" className="text-teal underline">
            Login as Approving Authority
          </Link>
        </p>
      </PageShell>
    );
  }

  async function act(id: string, status: string, note?: string) {
    try {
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

  return (
    <PageShell
      title="Approving Authority"
      subtitle="Final approval / rejection. Applicants are notified in-app."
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
                  Budget ₹{p.budgetTotal} · Reviewer score: {p.score ?? "-"}
                </p>
              </div>
              <StatusBadge status={p.status} />
            </div>
            <div className="action-row mt-4">
              <button
                type="button"
                className="btn-teal"
                onClick={() =>
                  void act(p.id, "APPROVED", "Final approval recorded")
                }
              >
                Final Approve
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => void act(p.id, "REVISION_REQUIRED")}
              >
                Revision Required
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => void act(p.id, "REJECTED", "Final rejection")}
              >
                Reject
              </button>
            </div>
          </div>
        ))}
        {queue.length === 0 && (
          <p className="text-sm text-muted">No items awaiting final decision.</p>
        )}
      </div>
    </PageShell>
  );
}
