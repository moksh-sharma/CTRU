"use client";

import { PageShell } from "@/components/shell";
import { useData } from "@/lib/data-context";

type Resource = {
  id: string;
  title: string;
  category: string;
  url?: string | null;
};

export default function ResourcesPage() {
  const { resources } = useData();
  return (
    <PageShell title="Resource Library" subtitle="CMS-managed downloadable materials.">
      <ul className="space-y-3">
        {(resources as Resource[]).map((r) => (
          <li
            key={r.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3"
          >
            <div>
              <div className="text-sm font-medium text-ink">{r.title}</div>
              <div className="text-xs text-muted">{r.category}</div>
            </div>
            {r.url ? (
              <a
                href={r.url}
                target="_blank"
                rel="noreferrer"
                className="btn-ghost btn-sm"
              >
                Open
              </a>
            ) : (
              <span className="text-xs text-muted">No link</span>
            )}
          </li>
        ))}
      </ul>
    </PageShell>
  );
}
