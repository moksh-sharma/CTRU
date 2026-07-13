"use client";

import { PageShell, StatusBadge } from "@/components/shell";
import { useData } from "@/lib/data-context";

type Call = {
  id: string;
  title: string;
  thematicArea: string;
  openDate: string;
  closeDate: string;
  status: string;
};

export default function CallsPage() {
  const { calls } = useData();
  return (
    <PageShell
      title="Calls for Proposals"
      subtitle="Grant cycles managed in the database by CTRU Administrator."
    >
      <div className="space-y-4">
        {(calls as Call[]).map((c) => (
          <article
            key={c.id}
            className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-line bg-white p-5"
          >
            <div className="min-w-0 flex-1">
              <StatusBadge status={c.status} />
              <h2 className="mt-2 font-display text-xl text-navy">{c.title}</h2>
              <p className="text-sm text-muted">{c.thematicArea}</p>
            </div>
            <div className="w-full text-sm text-muted sm:w-auto sm:text-right">
              <div>Opens: {String(c.openDate).slice(0, 10)}</div>
              <div>Closes: {String(c.closeDate).slice(0, 10)}</div>
            </div>
          </article>
        ))}
      </div>
    </PageShell>
  );
}
