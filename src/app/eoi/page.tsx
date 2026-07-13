"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { PageShell, StatusBadge } from "@/components/shell";
import { api, useData } from "@/lib/data-context";

const CATS = ["PI", "INSTITUTION", "SPONSOR", "CRO", "SMO", "LABORATORY"] as const;

type EOI = {
  id: string;
  category: string;
  name: string;
  district: string;
  therapeuticArea: string;
  accreditation?: string | null;
  experience?: string | null;
  status: string;
};

function EOIInner() {
  const { data: session } = useSession();
  const { eoi, refresh } = useData();
  const params = useSearchParams();
  const initial = params.get("cat") || "PI";
  const [cat, setCat] = useState(String(initial));
  const [district, setDistrict] = useState("");
  const [q, setQ] = useState("");
  const [form, setForm] = useState({
    name: "",
    district: "",
    therapeuticArea: "",
    accreditation: "",
    experience: "",
    contact: "",
  });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    return (eoi as EOI[]).filter((e) => {
      if (e.category !== cat) return false;
      if (district && !e.district.toLowerCase().includes(district.toLowerCase()))
        return false;
      if (
        q &&
        !`${e.name} ${e.therapeuticArea}`.toLowerCase().includes(q.toLowerCase())
      )
        return false;
      return true;
    });
  }, [eoi, cat, district, q]);

  return (
    <PageShell
      title="EOI & CTRU Directory"
      subtitle="Persisted enrollment with admin approval workflow."
    >
      <div className="mb-6 flex flex-wrap gap-2">
        {CATS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`rounded-full px-3 py-1.5 text-sm ${
              cat === c ? "bg-navy !text-white" : "border border-line bg-white"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="mb-6 grid gap-3 md:grid-cols-2">
        <input
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm"
          placeholder="Search name or therapeutic area"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <input
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm"
          placeholder="Filter by district"
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-display text-xl text-navy">Directory · {cat}</h2>
          {filtered.map((e) => (
            <div key={e.id} className="rounded-xl border border-line bg-white p-4">
              <div className="card-row">
                <div className="card-row-main">
                  <div className="font-medium text-navy">{e.name}</div>
                  <div className="text-xs text-muted">
                    {e.district} · {e.therapeuticArea}
                  </div>
                </div>
                <StatusBadge status={e.status} />
              </div>
              <div className="mt-2 text-xs text-muted">
                {e.accreditation} · {e.experience}
              </div>
              {session?.user?.role === "ADMIN" && e.status === "PENDING" && (
                <div className="action-row mt-3">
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
                </div>
              )}
            </div>
          ))}
        </div>

        <form
          className="rounded-xl border border-line bg-white p-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            try {
              await api("/api/eoi", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ category: cat, ...form }),
              });
              setMsg("EOI submitted for CTRU administrative review. It will appear below with Pending status until approved.");
              setForm({
                name: "",
                district: "",
                therapeuticArea: "",
                accreditation: "",
                experience: "",
                contact: "",
              });
              await refresh();
            } catch (err) {
              setError(err instanceof Error ? err.message : "EOI submit failed");
            }
          }}
        >
          <h2 className="font-display text-xl text-navy">Submit EOI · {cat}</h2>
          <div className="form-grid form-grid-2 mt-3">
            {(
              [
                ["name", "Name / Organisation"],
                ["district", "District"],
                ["therapeuticArea", "Therapeutic area"],
                ["accreditation", "Accreditation"],
                ["experience", "Experience"],
                ["contact", "Contact email"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="block text-sm">
                <span className="text-muted">{label}</span>
                <input
                  required
                  className="mt-1 w-full rounded-lg border border-line px-3 py-2"
                  value={form[key]}
                  onChange={(ev) =>
                    setForm((f) => ({ ...f, [key]: ev.target.value }))
                  }
                />
              </label>
            ))}
          </div>
          <button type="submit" className="btn-primary mt-4">
            Submit for Review
          </button>
          {msg && <p className="mt-2 text-sm text-ok">{msg}</p>}
          {error && <p className="mt-2 text-sm text-danger">{error}</p>}
        </form>
      </div>
    </PageShell>
  );
}

export default function EOIPage() {
  return (
    <Suspense fallback={<PageShell title="EOI & CTRU Directory" />}>
      <EOIInner />
    </Suspense>
  );
}
