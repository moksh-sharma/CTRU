"use client";

import { PageShell } from "@/components/shell";
import { useData } from "@/lib/data-context";

export default function EventsPage() {
  const { events } = useData();
  return (
    <PageShell title="Events & Workshops" subtitle="Capacity-building calendar.">
      <div className="space-y-4">
        {(
          events as {
            id: string;
            title: string;
            date: string;
            venue: string;
            note?: string | null;
          }[]
        ).map((e) => (
          <article
            key={e.id}
            className="rounded-xl border border-line bg-white p-5"
          >
            <div className="font-display text-xl text-navy">{e.title}</div>
            <p className="mt-1 text-sm text-muted">
              {String(e.date).slice(0, 10)} · {e.venue}
            </p>
            {e.note && <p className="mt-2 text-xs text-teal">{e.note}</p>}
          </article>
        ))}
      </div>
    </PageShell>
  );
}
