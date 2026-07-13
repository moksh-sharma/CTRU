"use client";

import { Suspense, use } from "react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { PageShell, StatusBadge } from "@/components/shell";
import { api } from "@/lib/data-context";
import { statusLabel } from "@/lib/rbac-client";

type ProposalDetail = {
  id: string;
  reference: string;
  title: string;
  status: string;
  thematicArea: string;
  studyType: string;
  duration: string;
  abstract: string;
  objectives: string;
  methodology: string;
  outcomes: string;
  piName: string;
  piEmail: string;
  coInvestigators?: string | null;
  institution: string;
  budgetTotal: string;
  budgetHeads?: string | null;
  budgetJustification?: string | null;
  iecStatus: string;
  ctriNumber?: string | null;
  history: { status: string; byUser: string; note?: string | null; createdAt: string }[];
  attachments: { id: string; fileName: string; size: number }[];
  queries: {
    id: string;
    question: string;
    response?: string | null;
    status: string;
    attachments?: { id: string; fileName: string }[];
  }[];
};

function ProposalDetailInner({ id }: { id: string }) {
  const search = useSearchParams();
  const { data: session } = useSession();
  const [proposal, setProposal] = useState<ProposalDetail | null>(null);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [editing, setEditing] = useState(search.get("edit") === "1");
  const [form, setForm] = useState<Partial<ProposalDetail>>({});

  async function load() {
    const res = await api<{ proposal: ProposalDetail }>(`/api/proposals/${id}`);
    setProposal(res.proposal);
    setForm(res.proposal);
  }

  useEffect(() => {
    load().catch((err) =>
      setError(err instanceof Error ? err.message : "Failed")
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (error && !proposal) {
    return (
      <PageShell title="Proposal">
        <p className="text-danger">{error}</p>
        <Link href="/applicant" className="text-teal underline">
          Back
        </Link>
      </PageShell>
    );
  }

  if (!proposal) {
    return <PageShell title="Loading proposal…" />;
  }

  const canEdit =
    ["DRAFT", "REVISION_REQUIRED"].includes(proposal.status) &&
    !!session?.user;

  async function saveEdit() {
    setError("");
    try {
      await api(`/api/proposals/${proposal!.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      setMsg("Saved");
      setEditing(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    }
  }

  async function resubmit() {
    setError("");
    try {
      await api(`/api/proposals/${proposal!.id}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "SUBMITTED",
          note: "Resubmitted after revision",
        }),
      });
      setMsg("Resubmitted for screening");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Resubmit failed");
    }
  }

  function field(key: keyof ProposalDetail, label: string, area = false) {
    const value = String(form[key] ?? "");
    if (!editing) return <Row k={label} v={value || "-"} />;
    return (
      <label className="block text-sm">
        <span className="text-xs text-muted">{label}</span>
        {area ? (
          <textarea
            className="mt-1 w-full rounded-lg border border-line px-3 py-2"
            rows={3}
            value={value}
            onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
          />
        ) : (
          <input
            className="mt-1 w-full rounded-lg border border-line px-3 py-2"
            value={value}
            onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
          />
        )}
      </label>
    );
  }

  return (
    <PageShell
      title={proposal.title}
      subtitle={`${proposal.reference} · Database record`}
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <StatusBadge status={proposal.status} />
        {canEdit && !editing && (
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={() => setEditing(true)}
          >
            Edit
          </button>
        )}
        {editing && (
          <>
            <button
              type="button"
              className="btn-primary btn-sm"
              onClick={() => void saveEdit()}
            >
              Save changes
            </button>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => {
                setForm(proposal);
                setEditing(false);
              }}
            >
              Cancel
            </button>
          </>
        )}
        {proposal.status === "REVISION_REQUIRED" && !editing && (
          <button
            type="button"
            className="btn-teal btn-sm"
            onClick={() => void resubmit()}
          >
            Resubmit
          </button>
        )}
        <Link href="/applicant" className="btn-ghost btn-sm">
          ← Back
        </Link>
      </div>
      {msg && <p className="mb-3 text-sm text-ok">{msg}</p>}
      {error && <p className="mb-3 text-sm text-danger">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Section title="Project">
            {field("title", "Title")}
            {field("thematicArea", "Thematic area")}
            {field("studyType", "Study type")}
            {field("duration", "Duration")}
            {field("abstract", "Abstract", true)}
            {field("objectives", "Objectives", true)}
            {field("methodology", "Methodology", true)}
            {field("outcomes", "Outcomes", true)}
          </Section>
          <Section title="Team & Budget">
            <div className={editing ? "form-grid form-grid-2" : "space-y-2"}>
              {field("piName", "PI name")}
              {field("piEmail", "PI email")}
              <div className={editing ? "form-span-2" : undefined}>
                {field("coInvestigators", "Co-Investigators", true)}
              </div>
              <div className={editing ? "form-span-2" : undefined}>
                {field("institution", "Institution")}
              </div>
              {field("budgetTotal", "Budget (INR)")}
              {field("budgetHeads", "Heads")}
              <div className={editing ? "form-span-2" : undefined}>
                {field("budgetJustification", "Justification", true)}
              </div>
            </div>
          </Section>
          <Section title="Ethics">
            {field("iecStatus", "IEC status")}
            {field("ctriNumber", "CTRI")}
          </Section>
          <Section title="Supporting documents">
            {proposal.attachments.length === 0 ? (
              <p className="text-sm text-muted">No documents.</p>
            ) : (
              <ul className="space-y-2">
                {proposal.attachments.map((a) => (
                  <li
                    key={a.id}
                    className="card-row rounded border border-line px-3 py-2 text-sm"
                  >
                    <span className="card-row-main truncate" title={a.fileName}>
                      {a.fileName}
                    </span>
                    <a
                      href={`/api/files/${a.id}`}
                      className="btn-ghost btn-sm"
                    >
                      Download
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
        <div className="space-y-4">
          <Section title="Status history">
            <ul className="space-y-2 text-sm">
              {proposal.history.map((h, i) => (
                <li key={i} className="border-l-2 border-teal pl-3">
                  <div className="font-medium text-navy">
                    {statusLabel(h.status)}
                  </div>
                  <div className="text-xs text-muted">
                    {String(h.createdAt).slice(0, 10)} · {h.byUser}
                  </div>
                  {h.note && <div className="text-xs text-muted">{h.note}</div>}
                </li>
              ))}
            </ul>
          </Section>
          {proposal.queries.length > 0 && (
            <Section title="Queries">
              {proposal.queries.map((q) => (
                <div key={q.id} className="mb-3 text-sm">
                  <StatusBadge status={q.status} />
                  <p className="mt-1">{q.question}</p>
                  {q.response && (
                    <p className="mt-1 text-ok">Response: {q.response}</p>
                  )}
                </div>
              ))}
            </Section>
          )}
        </div>
      </div>
    </PageShell>
  );
}

export default function ProposalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <Suspense fallback={<PageShell title="Loading proposal…" />}>
      <ProposalDetailInner id={id} />
    </Suspense>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-line bg-white p-5">
      <h2 className="font-display text-lg text-navy">{title}</h2>
      <div className="mt-3 space-y-2">{children}</div>
    </section>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="text-sm">
      <div className="text-xs text-muted">{k}</div>
      <div className="text-ink">{v}</div>
    </div>
  );
}
