# Project context for ChatGPT (copy everything below this line)

---

You are helping me with my university Software Engineering group project. Read this full context first. Then help me with what I ask next. **Answer in simple Roman Urdu (or simple English)**, explain one thing at a time, and do not invent facts about the project that are not written here.

## 1. The assignment (what the teacher asked for)
- Build a **Migration Assessment and Relocation Recommendation Platform**.
- A migration consultancy business offers customers in **Pakistan** a paid assessment.
- The customer submits their profile and documents, pays a fee, and receives the **3 best destination countries** for migration, with reasons.
- A **human reviewer must approve every report** before the customer sees it. AI or the system must never release a report on its own.
- **Visa filing is out of scope.**
- Required features from the brief:
  - Login/Signup with email and password.
  - Three fixed roles: **Customer, Business Owner, Reviewer**.
  - A dashboard per role. The Owner sees totals of done and in-process applications; the Customer sees their own applications.
  - A customer can submit **multiple applications**.
  - Customer pages to submit and view information.
  - Reviewer pages to view data, assess it and score it.
  - The Business Owner can **configure scoring**.
  - An AI agent is **optional**.
- **What we must submit:**
  1. An **SRS** with BRD, FRD and Acceptance Criteria.
  2. A **GitHub repo link** containing these 6 files: `intent.md`, `specs.md`, `design.md`, `tasks.md`, `test-results.md`, `release-checklist.md`.
- **Process:** we must follow **AWS AI-DLC** (AI-Driven Development Life Cycle), as taught in the teacher's slides (Session 7). The phases are Inception → Construction → Operations. The rule is "AI proposes, people validate". The slides are a reference for the **process only**. The requirements come only from the assignment wording.

## 2. Team (4 members, AI-DLC roles)
| Member | Name | Role |
|---|---|---|
| M1 | Muhammad Hasan Najeeb | Product Owner + Business Analyst |
| M2 | Muhammad Umer | Architect / Backend Developer |
| M3 | Rehan Ahmed | Frontend Developer + Operations / Coordinator |
| M4 | Muneeb Jilani | QA / Testing + Domain assessor |

The code was generated with an AI assistant (Claude Code) and reviewed by people. `tasks.md` has a "Reviewed" checkbox for each task that each member must tick after checking their part.

## 3. Links
- **GitHub (public):** https://github.com/2522-4cs-028-collab/migration-assessment-platform
- **Live site (Vercel):** https://software-engineering-project-gamma.vercel.app/

## 4. Agreed decisions (from `docs/decision-log.md`)
- **D-002:** 7 destination countries: Canada, Australia, UK, Germany, New Zealand, USA, Italy.
- **D-003:** 4 migration categories: Skilled work, Study, Family/Spouse, Business/Investment. That gives 28 pathways (7 × 4).
- **D-006:** Customers are in Pakistan only, and prices are in PKR.
- **D-007:** A fixed fee per application (default PKR 15,000, editable by the Owner). Payment happens after the form and documents are complete. Payment is **mock/simulated** (JazzCash/Easypaisa/card shown as options; no real money).
- **D-009:** Only the assigned **Reviewer** approves and releases a report. Release needs a confirmation tick and is written to the audit log.
- **D-010:** Hybrid scoring:
  - The system suggests scores from configured rules.
  - The reviewer verifies each criterion and can override a score, but must give a reason.
- **D-011:** One category per application. A country is "eligible" if its score % ≥ the pathway threshold. The report shows the top 3 by % and never pads the list with ineligible countries.
- **D-012:** Status workflow: draft → payment_pending → submitted → under_review → (info_requested ↔ under_review) → assessed → report_released. A report can also be cancelled or rejected.
- **D-014:** Stack: **Node.js + Express 5 + EJS (server-rendered) + SQLite (built-in `node:sqlite`) + Multer** for uploads. Only 3 runtime libraries.
- **D-015 (deadline):** Because the deadline was the same night:
  - **The scoring rules are illustrative samples, not official immigration criteria.** Each pathway is marked "unverified" and links to the official government portal. The Owner can edit the rules and mark them verified.
  - **The optional AI agent was not built.**
- **D-016:** Deployment:
  - Cloudflare Tunnel was used for a laptop-based demo.
  - Render needed a credit card, so the final hosting is **Vercel** (free, no card).

## 5. How the system works (features built)
- **Customer:**
  - Sign up and fill in a profile (phone, CNIC validation).
  - Create an application and choose a category.
  - Fill in category-specific fields (age, education, English score, experience, funds, etc.).
  - Upload documents (PDF/JPG/PNG, max 5 MB, checked by real file content).
  - Pay (simulated success or failure, with retry).
  - Track status and answer reviewer info requests.
  - View the released report: top 3 countries, a score breakdown per criterion, reviewer comments, sources and a disclaimer.
- **Business Owner:**
  - Dashboard with application counts (done / in process / waiting).
  - Assign reviewers and create reviewer accounts.
  - **Score configuration:** thresholds, criterion weights, point bands, source URL and verification status per pathway (versioned, audit-logged), and the fee.
  - View the audit log.
- **Reviewer:**
  - See assigned applications and open documents.
  - Mark each criterion verified and override scores (a reason is required).
  - Request more info from the customer, or reject.
  - Complete the assessment with comments, preview the draft report, then **Approve & release**. Release requires a confirmation tick.
- **Scoring formula:** pathway % = Σ(points × weight) / Σ(max points × weight) × 100. Unverified criteria score 0.
- **Security:**
  - scrypt password hashing and server-side sessions (HttpOnly cookie, 8 h).
  - CSRF tokens on every form and security headers (CSP, X-Frame-Options, nosniff).
  - Role checks plus object-level ownership checks. Another user's data returns "not found".
  - Audit log for sensitive actions.
  - No secrets in git (`.env` is ignored; `.env.example` has placeholders).
- **Signup creates Customers only.** The Owner and Reviewer are single fixed accounts created from environment variables (`SEED_OWNER_*`, `SEED_REVIEWER_*`). An optional ready-made demo customer comes from `SEED_CUSTOMER_*`.

## 6. Repository layout
```
intent.md, specs.md, design.md, tasks.md, test-results.md, release-checklist.md   (the 6 required files)
README.md                     setup, run, test, demo script
docs/SRS.md                   full SRS: BRD, FRD, NFR, use cases, user stories, Given/When/Then acceptance criteria, traceability
docs/decision-log.md          decisions D-001 … D-016
docs/assignment-requirements.md   brief turned into IDs A-01…A-08, B-01…B-11, S-01…S-08
docs/aidlc-alignment.md       how the team applied AI-DLC
docs/deployment.md            Cloudflare Tunnel / Render / Vercel steps
docs/submission-guide.md      what to submit + viva Q&A (Roman Urdu)
src/app.js, src/server.js, src/db.js, src/seed-data.js, src/seed-accounts.js
src/domain/ (scoring.js, workflow.js, fields.js)   pure logic, unit-tested
src/services/ (auth, applications, assessment, catalog)   permissions + transactions + audit
src/routes/ (auth, customer, reviewer, owner, shared)   src/views/ (EJS)
api/index.js + vercel.json    Vercel serverless entry
render.yaml                   optional Render blueprint
test/unit, test/integration   automated tests
```

## 7. Testing
- `npm test` runs **56 automated tests** (20 unit + 36 integration). The last run passed **56/56** on Node v26.
- During development, a real bug was found and fixed: the form body parser turned numeric keys like `c[12]` into arrays, which saved scores on the wrong criteria. The fix was to prefix keys with `k` (`c[k12]`). This is recorded in `test-results.md`.
- **Not yet done:** a manual full-flow walkthrough by the team, cross-browser checks, load testing and an accessibility audit. These are listed honestly as pending.

## 8. Running it
- Local:
  - `npm install`
  - Copy `.env.example` to `.env` and set the `SEED_*` values.
  - `npm start` (it creates the database, sample rules and the staff accounts), then open http://localhost:3000.
- Laptop live demo: `npm start` in one terminal and `npm run tunnel` (Cloudflare quick tunnel) in a second.
- **Vercel:**
  - The app runs as a serverless function. The database is in `/tmp`, so it is **temporary**: customer data and logins reset after idle time or a redeploy.
  - The staff accounts and sample rules are recreated automatically from the environment variables.
  - Demo tip: show the whole flow in one go.

## 9. Current status / what is still pending
- Done: the app, the SRS, the 6 files, README, 56/56 tests, a GitHub push and the Vercel deployment.
- **Pending (by us):**
  1. In Vercel → Project → Settings → Environment Variables, add `SEED_OWNER_EMAIL/PASSWORD`, `SEED_REVIEWER_EMAIL/PASSWORD` and `SEED_CUSTOMER_EMAIL/PASSWORD`, then **Redeploy**, so that the Owner and Reviewer can log in on the live site. The demo emails are owner@demo.test, reviewer@demo.test and customer@demo.test. The passwords are kept privately and are not in this prompt.
  2. Manually walk through the demo: Customer → Owner assigns a reviewer → Reviewer scores and releases → Customer views the report → a security check that customer B cannot open customer A's application.
  3. Each member ticks "Reviewed" in `tasks.md`, and the Product Owner ticks **Approve** in `release-checklist.md`.
  4. Export the SRS to Word/PDF if the teacher wants a file.
- **Known limitations:**
  - Sample (not official) scoring rules.
  - Mock payment and no refunds.
  - No AI agent.
  - No email notifications and no password reset.
  - No login rate limiting and no malware scanning.
  - The Owner can edit but not add countries or criteria.
  - A temporary database on Vercel.

## 10. Rules you must follow when helping me
- Never claim a test passed unless it was actually run.
- Never present the sample scoring rules as official immigration requirements, and never say a visa is guaranteed.
- Do not invent work that team members did not do.
- Never put real passwords or secrets in the code or the public repo.
- Keep the 6 root files and `docs/SRS.md` consistent if anything changes.

My question / what I need help with is:
