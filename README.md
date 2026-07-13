# CTRU Portal - Phase I (Full Stack)

Database-backed Clinical Research Management System for CHAKRA CTRU.

## Stack

- Next.js 15 (App Router)
- Prisma + SQLite (swap `DATABASE_URL` to PostgreSQL for production)
- Auth.js (NextAuth v5) credentials + RBAC
- Local file storage (`uploads/`)
- Audit log + in-app notifications

## Setup

```bash
cd ctru-portal
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev
```

Open http://localhost:3000

## Demo accounts (password: `Demo@123`)

| Role | Email |
|------|-------|
| Investigator / PI | investigator@ctru.demo |
| CTRU Administrator | admin@ctru.demo |
| Scientific Reviewer | reviewer@ctru.demo |
| Committee Member | committee@ctru.demo |
| Approving Authority | authority@ctru.demo |
| Sponsor | sponsor@ctru.demo |

Applicants can also **self-register** from `/login`.

## Phase I covered

- Public hub (calls, announcements, resources, events, EOI directory)
- Self-registration (applicant roles) + admin-created internal roles
- 5-step proposal wizard with real file uploads
- Workflow engine with role-gated transitions
- Queries + grievance redressal
- Reviewer COI / scoring
- Committee + final authority decisions
- Post-award sanction + admin Clinical Trials Registry
- Tamper-evident audit trail
- Notifications for status changes

## Production notes

- Change `AUTH_SECRET` and use PostgreSQL
- Put `uploads/` on encrypted object storage
- Enable HTTPS, MFA, captcha, CERT-In audit before go-live
- Configure SMS/email gateways for RFI notification requirements
