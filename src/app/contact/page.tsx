"use client";

import { useState } from "react";
import { PageShell } from "@/components/shell";

export default function ContactPage() {
  const [sent, setSent] = useState(false);

  return (
    <PageShell
      title="Get in Touch"
      subtitle="Reach the CHAKRA team or send feedback about the Clinical Trials Unit portal."
    >
      <div className="grid items-stretch gap-6 lg:grid-cols-2">
        <div className="panel flex h-full flex-col p-6">
          <h2 className="font-display text-xl text-navy">Contact Us</h2>
          <dl className="mt-4 flex-1 space-y-4 text-sm">
            <div>
              <dt className="font-bold text-navy">Phone</dt>
              <dd className="mt-1 text-muted">
                0253 - 2539343
                <br />
                0253 - 6659343
              </dd>
            </div>
            <div>
              <dt className="font-bold text-navy">Email</dt>
              <dd className="mt-1">
                <a
                  href="mailto:admin@chakra-coe.com"
                  className="text-teal hover:underline"
                >
                  admin@chakra-coe.com
                </a>
              </dd>
            </div>
            <div>
              <dt className="font-bold text-navy">Location</dt>
              <dd className="mt-1 text-muted">
                MUHS Campus, Survey No.33, Dindori Road, Mhasrul, Nashik,
                Maharashtra 422004, IN
              </dd>
            </div>
          </dl>
          <a
            href="https://chakra-coe.com/"
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex text-sm font-bold text-saffron hover:underline"
          >
            More on chakra-coe.com →
          </a>
        </div>

        <form
          className="panel flex h-full flex-col p-6"
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
          }}
        >
          <h2 className="font-display text-xl text-navy">Send a message</h2>
          <div className="form-grid form-grid-2 mt-4 flex-1 content-start">
            <label className="block text-sm">
              Full name *
              <input required className="mt-1 w-full" />
            </label>
            <label className="block text-sm">
              Work email *
              <input type="email" required className="mt-1 w-full" />
            </label>
            <label className="form-span-2 block text-sm">
              Subject *
              <input required className="mt-1 w-full" />
            </label>
            <label className="form-span-2 block text-sm">
              Message *
              <textarea required rows={4} className="mt-1 w-full" />
            </label>
          </div>
          <button type="submit" className="btn-teal mt-4 self-start">
            Send now
          </button>
          {sent && (
            <p className="mt-3 text-sm text-ok">
              Thank you - your message has been recorded (demo).
            </p>
          )}
        </form>
      </div>
    </PageShell>
  );
}
