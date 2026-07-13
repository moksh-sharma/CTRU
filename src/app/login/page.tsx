"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { PageShell } from "@/components/shell";
import { dashboardPath, ROLE_DESCRIPTIONS, roleLabel } from "@/lib/rbac-client";
import { api } from "@/lib/data-context";

const DEMO = [
  { email: "investigator@ctru.demo", role: "INVESTIGATOR" },
  { email: "admin@ctru.demo", role: "ADMIN" },
  { email: "reviewer@ctru.demo", role: "REVIEWER" },
  { email: "committee@ctru.demo", role: "COMMITTEE" },
  { email: "authority@ctru.demo", role: "AUTHORITY" },
  { email: "sponsor@ctru.demo", role: "SPONSOR" },
] as const;

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [reg, setReg] = useState({
    name: "",
    email: "",
    password: "Demo@123",
    role: "INVESTIGATOR",
    institution: "",
    designation: "",
  });

  async function loginWith(emailValue: string, passwordValue: string) {
    setError("");
    const res = await signIn("credentials", {
      email: emailValue,
      password: passwordValue,
      redirect: false,
    });
    if (res?.error) {
      setError("Invalid email or password");
      return;
    }
    const demo = DEMO.find((d) => d.email === emailValue);
    router.push(demo ? dashboardPath(demo.role) : "/applicant");
    router.refresh();
  }

  async function onRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reg),
      });
      await loginWith(reg.email, reg.password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    }
  }

  return (
    <PageShell
      title="Login / Register"
      subtitle="Access the CTRU portal with your registered credentials, create an applicant account, or use a demonstration role for training."
    >
      <div className="page-narrow">
        <div className="mb-4 flex rounded-xl border border-line bg-sand p-1">
          <button
            type="button"
            className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
              mode === "login"
                ? "bg-navy !text-white shadow-sm"
                : "text-muted hover:text-navy"
            }`}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
              mode === "register"
                ? "bg-teal !text-white shadow-sm"
                : "text-muted hover:text-navy"
            }`}
            onClick={() => {
              setMode("register");
              setError("");
            }}
          >
            Register (applicant)
          </button>
        </div>

        <div className="rounded-xl border border-line bg-white p-6">
          {mode === "login" ? (
            <>
              <h2 className="font-display text-xl text-navy">Sign in</h2>
              <p className="mt-1 text-sm text-muted">
                Use your registered email, or pick a demo account below.
              </p>
              <form
                className="mt-4 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  void loginWith(email, password);
                }}
              >
                <label className="block text-sm">
                  Email
                  <input
                    type="email"
                    className="mt-1 w-full rounded-lg border border-line px-3 py-2"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </label>
                <label className="block text-sm">
                  Password
                  <input
                    type="password"
                    className="mt-1 w-full rounded-lg border border-line px-3 py-2"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </label>
                <button type="submit" className="btn-primary w-full">
                  Sign in
                </button>
              </form>
              <p className="mt-4 text-center text-sm text-muted">
                New applicant?{" "}
                <button
                  type="button"
                  className="font-semibold text-teal underline"
                  onClick={() => setMode("register")}
                >
                  Create an account
                </button>
              </p>
            </>
          ) : (
            <>
              <h2 className="font-display text-xl text-navy">
                Register as applicant
              </h2>
              <p className="mt-1 text-sm text-muted">
                For Investigators, Sponsors, CRO, SMO, or Institution reps.
                Internal CTRU roles are admin-managed.
              </p>
              <form className="mt-4 space-y-3" onSubmit={onRegister}>
                {(
                  [
                    ["name", "Full name"],
                    ["email", "Institutional email"],
                    ["password", "Password (min 8 characters)"],
                    ["institution", "Institution"],
                    ["designation", "Designation"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="block text-sm">
                    {label}
                    <input
                      type={key === "password" ? "password" : "text"}
                      className="mt-1 w-full rounded-lg border border-line px-3 py-2"
                      value={reg[key]}
                      onChange={(e) =>
                        setReg((r) => ({ ...r, [key]: e.target.value }))
                      }
                      required={key !== "designation"}
                      minLength={key === "password" ? 8 : undefined}
                    />
                  </label>
                ))}
                <label className="block text-sm">
                  Role
                  <select
                    className="mt-1 w-full rounded-lg border border-line px-3 py-2"
                    value={reg.role}
                    onChange={(e) =>
                      setReg((r) => ({ ...r, role: e.target.value }))
                    }
                  >
                    <option value="INVESTIGATOR">Investigator / PI</option>
                    <option value="SPONSOR">Sponsor</option>
                    <option value="CRO">CRO</option>
                    <option value="SMO">SMO</option>
                    <option value="INSTITUTION">
                      Institution Representative
                    </option>
                  </select>
                </label>
                <button type="submit" className="btn-teal w-full">
                  Create account &amp; sign in
                </button>
              </form>
              <p className="mt-4 text-center text-sm text-muted">
                Already have an account?{" "}
                <button
                  type="button"
                  className="font-semibold text-navy underline"
                  onClick={() => setMode("login")}
                >
                  Sign in
                </button>
              </p>
            </>
          )}
          {error && <p className="mt-3 text-sm text-danger">{error}</p>}
        </div>
      </div>

      <div className="mt-10">
        <h2 className="font-display text-xl text-navy">Demo accounts</h2>
        <p className="mt-1 text-sm text-muted">
          Password for all: <strong>Demo@123</strong>
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {DEMO.map((d) => (
            <button
              key={d.email}
              type="button"
              onClick={() => void loginWith(d.email, "Demo@123")}
              className="rounded-xl border border-line bg-white p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="text-xs font-semibold uppercase tracking-wide text-teal">
                Demo
              </div>
              <div className="mt-1 font-medium text-navy">
                {roleLabel(d.role)}
              </div>
              <p className="mt-1 line-clamp-2 text-xs text-muted">
                {ROLE_DESCRIPTIONS[d.role]}
              </p>
              <div className="mt-2 text-[11px] text-muted">{d.email}</div>
            </button>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
