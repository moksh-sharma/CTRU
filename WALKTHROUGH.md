# Manager Demo Walkthrough - CTRU Phase I (Full Stack)

**URL:** http://localhost:3000  
**Demo password (all seeded accounts):** `Demo@123`  
**Tip:** Use **Quick demo as** chips in the header - each signs in via real auth and opens that role’s dashboard.

---

## 0. Opening (30 seconds)

1. Open the home page.
2. Point out: Government of Maharashtra / CHAKRA branding, public hub, scrolling **Notifications**, **Calls for Proposals**, **EOI** entry points.
3. Say: *“This is Phase I CRMS - database, authentication, file storage, workflow engine, and audit trail - not a click-through mock.”*

---

## 1. Public discovery (1 min)

| Click | What to say |
|-------|-------------|
| **Calls** | Open / Upcoming / Closed cycles from the database |
| **EOI / Directory** | Approved profiles; submit EOI (pending admin approval) |
| **Resources / Events / Contact** | CMS content + helpdesk |

---

## 2. End-to-end proposal pipeline (8-10 min)

### A. Investigator submits
1. Click **Investigator / PI** (header chip) or login `investigator@ctru.demo` / `Demo@123`.
2. Dashboard → **+ New Proposal**.
3. Walk the **5 steps**: Project → Team → Budget → Ethics → Documents (real file upload).
4. **Submit Application** (or Save as Draft).
5. Open the proposal → **status history** + attachments.

### B. Admin screens
1. Switch to **CTRU Administrator** (`admin@ctru.demo`).
2. Find the new proposal (or seed `PR-2026-002` for query demo).
3. **Raise Query** → status **QUERY_RAISED** (audit + notification).

### C. Investigator responds
1. Switch back to **Investigator / PI**.
2. Under **Queries** → response (+ optional files) → **Submit Response**.
3. Status → **RESPONSE_SUBMITTED**.

### D. Admin assigns reviewer
1. **Assign Reviewer** / **Forward to Scientific Review**.

### E. Scientific review
1. **Scientific Reviewer** (`reviewer@ctru.demo`).
2. COI → score → recommendation → forward to committee.

### F. Committee
1. **Committee Member** → recommend approve → **PENDING_FINAL_DECISION**.

### G. Approving Authority
1. **Approving Authority** → **Final Approve** → **APPROVED**.

### H. Admin closes the loop
1. **Generate Sanction** and/or **Publish to Registry**.
2. **Trials Registry** tab → new record.
3. Optional: **EOI Review**, **Grievances**, **Audit / Reports**.

---

## 3. Shortcut demo (short on time)

1. **Reviewer** → `PR-2026-001` (assigned) → score & forward.
2. **Committee** → recommend approve.
3. **Authority** → final approve.
4. **Admin** → publish to registry.

Query shortcut: **Admin** on `PR-2026-002` → **Investigator** responds.

---

## 4. Talking points

- **Auth:** NextAuth credentials; applicants self-register; internal roles admin-managed.
- **Workflow:** Role-gated status transitions with query feedback loops.
- **Files:** Disk storage under `uploads/` with download API.
- **Audit:** Actions logged; proposal history on every record.
- **EOI Directory:** Statewide research-ready network (admin approval gate).
- **Phase II (not in this build):** Marathi, payments, public registry analytics, MFA/SMS gateways, CERT-In hardening, PostgreSQL.

---

## 5. Reset demo data

```bash
cd ctru-portal
npx prisma migrate reset --force
```

(Reseeds users, calls, proposals, EOI, CMS. Password remains `Demo@123`.)

---

## Pipeline status map

```
DRAFT → SUBMITTED → UNDER_REVIEW → QUERY_RAISED ⇄ RESPONSE_SUBMITTED
  → UNDER_SCIENTIFIC_REVIEW → COMMITTEE_REVIEW → PENDING_FINAL_DECISION
  → APPROVED → SANCTIONED → PUBLISHED (Registry) → ACTIVE
```
