"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { signIn, signOut, useSession } from "next-auth/react";
import {
  dashboardPath,
  roleLabel,
  statusLabel,
} from "@/lib/rbac-client";
import { api, useData } from "@/lib/data-context";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/calls", label: "Calls" },
  { href: "/eoi", label: "EOI Directory" },
  { href: "/resources", label: "Resources" },
  { href: "/events", label: "Events" },
  { href: "/contact", label: "Contact" },
];

const DEMO_LOGINS = [
  { email: "investigator@ctru.demo", role: "INVESTIGATOR" as const },
  { email: "admin@ctru.demo", role: "ADMIN" as const },
  { email: "reviewer@ctru.demo", role: "REVIEWER" as const },
  { email: "committee@ctru.demo", role: "COMMITTEE" as const },
  { email: "authority@ctru.demo", role: "AUTHORITY" as const },
  { email: "sponsor@ctru.demo", role: "SPONSOR" as const },
];

function NotificationBell() {
  const { data: session } = useSession();
  const { notifications, refresh } = useData();
  const [open, setOpen] = useState(false);
  const items =
    (notifications as {
      id: string;
      title: string;
      message: string;
      read: boolean;
      createdAt: string;
    }[]) ?? [];
  const unread = items.filter((n) => !n.read).length;

  if (!session?.user) return null;

  async function markRead() {
    try {
      await api("/api/notifications", { method: "PATCH" });
      await refresh();
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        className="relative inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3 text-xs font-semibold text-navy hover:border-teal hover:text-teal"
        aria-label="Notifications"
        onClick={() => {
          setOpen((o) => !o);
          if (!open && unread > 0) void markRead();
        }}
      >
        Alerts
        {unread > 0 && (
          <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-saffron px-1 text-[10px] font-bold leading-none !text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 cursor-default"
            aria-label="Close notifications"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 z-50 mt-2 w-80 max-w-[90vw] overflow-hidden rounded-xl border border-line bg-white shadow-lg">
            <div className="border-b border-line bg-navy px-3 py-2 text-xs font-semibold uppercase tracking-wide !text-white">
              Notifications
            </div>
            <ul className="max-h-72 overflow-y-auto">
              {items.length === 0 ? (
                <li className="px-3 py-4 text-sm text-muted">No notifications.</li>
              ) : (
                items.slice(0, 12).map((n) => (
                  <li
                    key={n.id}
                    className={`border-b border-line px-3 py-2.5 text-sm last:border-0 ${
                      n.read ? "bg-white" : "bg-sand/70"
                    }`}
                  >
                    <div className="font-semibold text-navy">{n.title}</div>
                    <div className="text-xs text-muted">{n.message}</div>
                  </li>
                ))
              )}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}

export function SiteHeader() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const user = session?.user;
  const [loginOpen, setLoginOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);

  async function switchRole(email: string) {
    setLoginOpen(false);
    setAccountOpen(false);
    await signIn("credentials", {
      email,
      password: "Demo@123",
      redirect: false,
    });
    const demo = DEMO_LOGINS.find((d) => d.email === email);
    if (demo) router.push(dashboardPath(demo.role));
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-white/95 backdrop-blur-md">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <div className="border-b border-line/70 bg-sand/80 text-[11px] text-muted">
        <div className="page-container flex items-center justify-between gap-3 py-1.5">
          <span className="min-w-0 truncate">
            <span className="sm:hidden">CHAKRA · MEDD, Maharashtra</span>
            <span className="hidden sm:inline">
              Centre for Health, Applied Knowledge and Research Autonomy (CHAKRA)
            </span>
          </span>
          <a
            href="https://chakra-coe.com/"
            target="_blank"
            rel="noreferrer"
            className="shrink-0 font-semibold text-teal hover:underline"
          >
            chakra-coe.com
          </a>
        </div>
      </div>

      <div className="page-container flex items-center gap-3 py-3 md:gap-4">
        <Link href="/" className="flex min-w-0 items-center gap-2.5 md:gap-3">
          <img
            src="/chakra-logo.png"
            alt="CHAKRA"
            className="h-10 w-auto shrink-0 object-contain sm:h-11 md:h-12"
          />
          <div className="hidden min-w-0 leading-snug sm:block">
            <div className="font-display text-sm text-navy md:text-base lg:text-lg">
              Clinical Trials Unit
            </div>
            <div className="truncate text-[11px] text-muted md:text-xs">
              Research Proposals Portal · MEDD, Maharashtra
            </div>
          </div>
        </Link>

        <nav
          className="ml-auto hidden min-w-0 items-center gap-0.5 lg:flex"
          aria-label="Main"
        >
          {NAV.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-2.5 py-1.5 text-[13px] font-semibold whitespace-nowrap transition xl:px-3 ${
                  active
                    ? "bg-navy !text-white"
                    : "text-ink/75 hover:bg-sand hover:text-navy"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 lg:ml-1">
          <button
            type="button"
            className="inline-flex h-9 items-center rounded-full border border-line px-3 text-xs font-semibold text-navy lg:hidden"
            onClick={() => setNavOpen((o) => !o)}
            aria-expanded={navOpen}
          >
            Menu
          </button>

          {user ? (
            <>
              <NotificationBell />
              <Link
                href={dashboardPath(user.role)}
                className="btn-teal btn-sm hidden sm:inline-flex"
              >
                Dashboard
              </Link>
              <div className="relative">
                <button
                  type="button"
                  className="inline-flex h-9 max-w-[9rem] items-center gap-1 rounded-full border border-line bg-white px-2.5 text-xs font-semibold text-navy hover:border-teal sm:max-w-[11rem] sm:px-3"
                  onClick={() => setAccountOpen((o) => !o)}
                >
                  <span className="truncate">{roleLabel(user.role)}</span>
                  <span aria-hidden>▾</span>
                </button>
                {accountOpen && (
                  <>
                    <button
                      type="button"
                      className="fixed inset-0 z-40 cursor-default"
                      aria-label="Close"
                      onClick={() => setAccountOpen(false)}
                    />
                    <div className="absolute right-0 z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line bg-white shadow-lg">
                      <div className="border-b border-line bg-sand px-3 py-2 text-xs break-all text-muted">
                        {user.email}
                      </div>
                      <Link
                        href={dashboardPath(user.role)}
                        className="block border-b border-line px-3 py-2.5 text-sm font-semibold text-teal hover:bg-sand sm:hidden"
                        onClick={() => setAccountOpen(false)}
                      >
                        Open Dashboard
                      </Link>
                      <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-muted">
                        Switch demo role
                      </div>
                      {DEMO_LOGINS.map((d) => (
                        <button
                          key={d.email}
                          type="button"
                          className={`block w-full px-3 py-2.5 text-left text-sm hover:bg-sand ${
                            user.email === d.email
                              ? "font-semibold text-teal"
                              : ""
                          }`}
                          onClick={() => void switchRole(d.email)}
                        >
                          {roleLabel(d.role)}
                        </button>
                      ))}
                      <button
                        type="button"
                        className="block w-full border-t border-line px-3 py-2.5 text-left text-sm text-danger hover:bg-sand"
                        onClick={() => signOut({ callbackUrl: "/" })}
                      >
                        Logout
                      </button>
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            <div className="relative">
              <button
                type="button"
                className="btn-primary btn-sm"
                onClick={() => setLoginOpen((o) => !o)}
              >
                <span className="sm:hidden">Login ▾</span>
                <span className="hidden sm:inline">Login / Register ▾</span>
              </button>
              {loginOpen && (
                <>
                  <button
                    type="button"
                    className="fixed inset-0 z-40 cursor-default"
                    aria-label="Close"
                    onClick={() => setLoginOpen(false)}
                  />
                  <div className="absolute right-0 z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line bg-white shadow-lg">
                    <Link
                      href="/login"
                      className="block border-b border-line px-3 py-2.5 text-sm font-semibold text-navy hover:bg-sand"
                      onClick={() => setLoginOpen(false)}
                    >
                      Go to Login / Register
                    </Link>
                    <div className="bg-sand px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-muted">
                      Demo · Demo@123
                    </div>
                    {DEMO_LOGINS.map((d) => (
                      <button
                        key={d.email}
                        type="button"
                        className="block w-full px-3 py-2.5 text-left text-sm hover:bg-sand"
                        onClick={() => void switchRole(d.email)}
                      >
                        <span className="font-medium">{roleLabel(d.role)}</span>
                        <span className="mt-0.5 block text-[11px] text-muted">
                          {d.email}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {navOpen && (
        <div className="border-t border-line bg-white px-4 py-2 lg:hidden">
          {NAV.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setNavOpen(false)}
                className={`block rounded-lg px-3 py-2.5 text-sm font-medium ${
                  active ? "bg-sand text-navy" : "text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          {user && (
            <Link
              href={dashboardPath(user.role)}
              onClick={() => setNavOpen(false)}
              className="mt-1 block rounded-lg bg-teal/10 px-3 py-2.5 text-sm font-semibold text-teal sm:hidden"
            >
              Dashboard
            </Link>
          )}
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-14 bg-navy-deep text-white/85">
      <div className="page-container grid gap-10 py-12 md:grid-cols-4">
        <div className="md:col-span-2">
          <img
            src="/chakra-logo.png"
            alt="CHAKRA"
            className="h-14 w-auto rounded-lg bg-white object-contain p-1.5"
          />
          <p className="mt-4 max-w-md text-sm leading-relaxed">
            CHAKRA is a pioneering initiative of the Government of Maharashtra,
            Medical Education and Drugs Department (MEDD), building Centres of
            Excellence for medical education, research, and patient care.
          </p>
          <a
            href="https://chakra-coe.com/"
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-block text-sm font-semibold text-[#f0d78c] hover:underline"
          >
            Visit chakra-coe.com →
          </a>
        </div>
        <div>
          <div className="mb-3 text-xs font-bold uppercase tracking-wide text-[#f0d78c]">
            Get Help
          </div>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/contact" className="hover:underline">
                Contact Us
              </Link>
            </li>
            <li>
              <Link href="/resources" className="hover:underline">
                Resources
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:underline">
                Login / Register
              </Link>
            </li>
            <li>
              <a href="https://chakra-coe.com/" className="hover:underline">
                About CHAKRA
              </a>
            </li>
          </ul>
        </div>
        <div>
          <div className="mb-3 text-xs font-bold uppercase tracking-wide text-[#f0d78c]">
            Contact Us
          </div>
          <p className="text-sm leading-relaxed">
            <strong className="text-white">Phone:</strong>
            <br />
            0253 - 2539343
            <br />
            0253 - 6659343
            <br />
            <br />
            <strong className="text-white">Email:</strong>
            <br />
            <a href="mailto:admin@chakra-coe.com" className="hover:underline">
              admin@chakra-coe.com
            </a>
            <br />
            <br />
            <strong className="text-white">Address:</strong>
            <br />
            MUHS Campus, Survey No.33, Dindori Road, Mhasrul, Nashik,
            Maharashtra 422004
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-3 text-center text-xs text-white/50">
        © CHAKRA {new Date().getFullYear()} · Clinical Trials Unit Portal · All
        Rights Reserved
      </div>
    </footer>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const label = statusLabel(status);
  const openish = [
    "OPEN",
    "APPROVED",
    "PUBLISHED",
    "SANCTIONED",
    "ACTIVE",
    "ONGOING",
    "RESPONDED",
    "COMPLETED",
  ];
  const warnish = [
    "UPCOMING",
    "PENDING",
    "SUBMITTED",
    "UNDER_REVIEW",
    "QUERY_RAISED",
    "RESPONSE_SUBMITTED",
    "UNDER_SCIENTIFIC_REVIEW",
    "COMMITTEE_REVIEW",
    "PENDING_FINAL_DECISION",
    "REVISION_REQUIRED",
    "IN_PROGRESS",
    "ON_HOLD",
    "QUERY",
  ];
  const dangerish = ["REJECTED", "TERMINATED"];
  const draftish = ["DRAFT", "CLOSED"];
  const cls = openish.includes(status)
    ? "status-open"
    : warnish.includes(status)
      ? "status-upcoming"
      : dangerish.includes(status)
        ? "status-danger"
        : draftish.includes(status)
          ? "status-draft"
          : "status-closed";
  return (
    <span className={`status-badge ${cls}`} title={label}>
      {label}
    </span>
  );
}

export function PageShell({
  children,
  title,
  subtitle,
  narrow,
}: {
  children?: React.ReactNode;
  title?: string;
  subtitle?: string;
  narrow?: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="page-container w-full flex-1 py-6 md:py-8">
        <div className={narrow ? "page-narrow" : undefined}>
          {(title || subtitle) && (
            <header className="mb-6 fade-up">
              {title && (
                <h1 className="font-display text-2xl leading-snug text-navy md:text-3xl">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted md:text-base">
                  {subtitle}
                </p>
              )}
            </header>
          )}
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
