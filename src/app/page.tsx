"use client";

import Link from "next/link";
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

type Announcement = { id: string; text: string; date: string };

const VERTICALS = [
  {
    title: "Faculty Development Academy",
    desc: "Empowering educators with advanced teaching methodologies and professional growth.",
  },
  {
    title: "Digital Health / Innovations",
    desc: "Transforming healthcare through digital innovations and health technology solutions.",
  },
  {
    title: "Simulation Lab",
    desc: "AR / VR based clinical competency training for healthcare professionals.",
  },
  {
    title: "Clinical Trials Unit",
    desc: "Spearheading clinical trials, translational research, and evidence generation - this portal.",
    highlight: true,
  },
  {
    title: "CHAKRA Innovation Cell",
    desc: "Accelerating clinically validated ideas into market-ready MedTech & HealthTech solutions.",
  },
];

const SERVICES = [
  {
    title: "Submit a proposal",
    desc: "5-step wizard for investigators, sponsors, CROs, SMOs and institutions.",
    href: "/login",
  },
  {
    title: "Calls for proposals",
    desc: "Browse open, upcoming and closed research funding cycles.",
    href: "/calls",
  },
  {
    title: "EOI directory",
    desc: "Enrol in the statewide research-ready network.",
    href: "/eoi",
  },
  {
    title: "Guidelines & resources",
    desc: "Forms, SOPs and regulatory guidance documents.",
    href: "/resources",
  },
];

export default function HomePage() {
  const { calls, announcements, loading } = useData();
  const callList = calls as Call[];
  const notes = announcements as Announcement[];
  const ticker = notes.length ? [...notes, ...notes] : [];

  return (
    <PageShell>
      <section className="hero-chakra fade-up px-6 py-12 md:px-10 md:py-16">
        <div className="flex flex-wrap items-start gap-6">
          <img
            src="/chakra-logo.png"
            alt="CHAKRA"
            className="h-16 w-auto rounded-xl bg-white object-contain p-2 shadow-sm md:h-20"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#f0d78c]">
              Government of Maharashtra · MEDD · MUHS Hub
            </p>
            <h1 className="mt-2 max-w-4xl font-display text-2xl leading-tight text-balance !text-white sm:text-3xl md:text-4xl lg:text-[2.75rem]">
              Clinical Trials &amp; Research Unit Portal
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/90 md:text-base">
              Online system for research proposal management under CHAKRA -
              submission, review, EOI enrollment, and the Clinical Trials
              Registry of Maharashtra.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/login" className="btn-gold">
                Login / Register
              </Link>
              <Link href="/calls" className="btn-outline-light">
                View calls for proposals
              </Link>
              <a
                href="https://chakra-coe.com/"
                target="_blank"
                rel="noreferrer"
                className="btn-outline-light"
              >
                About CHAKRA
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-5 overflow-hidden rounded-xl border border-line bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-line bg-navy px-3 py-2 text-xs font-bold uppercase tracking-wide !text-white">
          Important notifications
        </div>
        <div className="ticker-wrap">
          <div className="ticker-track px-4 text-sm text-ink">
            {loading && notes.length === 0 ? (
              <span>Loading notifications…</span>
            ) : ticker.length === 0 ? (
              <span>No active notifications at this time.</span>
            ) : (
              ticker.map((a, i) => (
                <span key={`${a.id}-${i}`} className="inline-flex items-center">
                  <span className="mr-2 font-bold text-saffron">●</span>
                  <span>
                    <strong>{String(a.date).slice(0, 10)}</strong> - {a.text}
                  </span>
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      <section className="mt-12 grid gap-8 lg:grid-cols-2">
        <div>
          <span className="section-kicker">About CHAKRA</span>
          <h2 className="section-title font-display text-2xl md:text-3xl">
            Building Centres of Excellence across Maharashtra
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted md:text-base">
            CHAKRA is a pioneering initiative of the Government of Maharashtra,
            Medical Education and Drugs Department (MEDD). It creates a
            hub-and-spoke network with MUHS and affiliated health sciences
            institutes to promote excellence in medical education, advanced
            research, and patient care.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted md:text-base">
            Established as a Section 8 company under MEDD and launched in 2025,
            CHAKRA partners with academic institutes, industry, and startups for
            clinical trials and healthcare innovation.
          </p>
          <a
            href="https://chakra-coe.com/"
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex text-sm font-bold text-teal hover:underline"
          >
            Read more on chakra-coe.com →
          </a>
        </div>
        <div className="vision-band p-6 md:p-8">
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#f0d78c]">
            CHAKRA&apos;s vision
          </span>
          <blockquote className="mt-3 font-display text-xl leading-snug !text-white md:text-2xl">
            &ldquo;Enable healthcare institutions in Maharashtra to become
            national leaders in medical education, healthcare delivery, and
            clinical research on par with world class institutions.&rdquo;
          </blockquote>
        </div>
      </section>

      <section className="mt-12">
        <span className="section-kicker">Five verticals</span>
        <h2 className="section-title font-display text-2xl md:text-3xl">
          Centres of Excellence under CHAKRA
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {VERTICALS.map((v) => (
            <article
              key={v.title}
              className={`panel card-lift flex h-full flex-col p-5 ${
                v.highlight ? "border-teal ring-1 ring-teal/30" : ""
              }`}
            >
              {v.highlight && (
                <span className="mb-2 inline-block rounded-full bg-teal/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-teal">
                  This portal
                </span>
              )}
              <h3 className="font-display text-lg text-navy">{v.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{v.desc}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <span className="section-kicker">Portal services</span>
        <h2 className="section-title font-display text-2xl md:text-3xl">
          What you can do here
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map((s) => (
            <Link key={s.title} href={s.href} className="panel card-lift flex flex-col p-5">
              <div className="font-semibold text-navy">{s.title}</div>
              <p className="mt-2 flex-1 text-sm text-muted">{s.desc}</p>
              <span className="mt-4 text-xs font-bold uppercase tracking-wide text-saffron">
                Open →
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <span className="section-kicker">Research cycles</span>
            <h2 className="section-title font-display text-2xl md:text-3xl">
              Calls for proposals
            </h2>
          </div>
          <Link href="/calls" className="text-sm font-bold text-teal hover:underline">
            View all
          </Link>
        </div>
        <div className="overflow-x-auto rounded-xl border border-line bg-white">
          <table className="data-table min-w-[36rem] text-left text-sm">
            <thead className="bg-sand text-xs font-bold uppercase tracking-wide text-muted">
              <tr>
                <th className="w-[7.5rem]">Status</th>
                <th>Title</th>
                <th className="w-[28%]">Thematic area</th>
                <th className="w-[6.5rem]">Open</th>
                <th className="w-[6.5rem]">Close</th>
              </tr>
            </thead>
            <tbody>
              {callList.map((c) => (
                <tr key={c.id} className="border-t border-line">
                  <td>
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="cell-clip font-medium text-navy" title={c.title}>
                    {c.title}
                  </td>
                  <td className="cell-clip text-muted" title={c.thematicArea}>
                    {c.thematicArea}
                  </td>
                  <td className="whitespace-nowrap">
                    {String(c.openDate).slice(0, 10)}
                  </td>
                  <td className="whitespace-nowrap">
                    {String(c.closeDate).slice(0, 10)}
                  </td>
                </tr>
              ))}
              {callList.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-muted">
                    No calls published yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-12 grid gap-4 md:grid-cols-3">
        {[
          {
            t: "Enable educational excellence",
            d: "Capacity building, curriculum expansion, and leadership pipelines across spokes.",
          },
          {
            t: "Advance research",
            d: "High-quality translational, interdisciplinary and clinical research projects.",
          },
          {
            t: "Enhance patient care",
            d: "Improve quality and affordability of care through innovation and training.",
          },
        ].map((a) => (
          <div key={a.t} className="panel p-5">
            <div className="h-1 w-10 rounded-full bg-gradient-to-r from-saffron via-gold to-leaf" />
            <h3 className="mt-3 font-display text-lg text-navy">{a.t}</h3>
            <p className="mt-2 text-sm text-muted">{a.d}</p>
          </div>
        ))}
      </section>
    </PageShell>
  );
}
