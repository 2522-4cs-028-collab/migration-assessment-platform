# Specifications

This file is the engineering specification. The complete SRS (BRD + FRD + NFR + acceptance criteria) is [`docs/SRS.md`](docs/SRS.md); requirement IDs below match it.

## 1. Functional specification (summary)

| Module | Requirements | Key behaviour |
|---|---|---|
| Authentication | FR-AUTH-01..07 | Email/password, scrypt hashes, 8 h server-side sessions, generic login error, logout, deactivation ends sessions |
| Authorization | FR-AUTH-06, NFR-SEC-04 | Role guard on every route; object checks (owner/assignee) in services; unknown/forbidden objects → 404 |
| Dashboards | FR-DASH-01..04 | Customer: own applications. Reviewer: assigned queue. Owner: totals, done, in process, revenue, per category, filter |
| Profile | FR-PROF-01..02 | Phone, CNIC, DOB, city, marital status, dependents; required before applying |
| Applications | FR-APP-01..08 | One category each, unlimited per customer, partial save in Draft, completeness check before payment |
| Documents | FR-DOC-01..05 | PDF/JPG/PNG ≤ 5 MB, magic-number check, random storage names, owner + assigned reviewer access only |
| Payment (mock) | FR-PAY-01..04 | Fee captured at "proceed", simulated success/failure, unique reference, no double payment |
| Review | FR-REV-01..07 | Assign, request info, verify, override with reason, complete with comments, reopen, reject |
| Configuration | FR-CFG-01..05 | Fee, thresholds, active flag, verification status + source + date, weights, bands; versioned + audited |
| Recommendation | FR-REC-01..04 | Suggested and final % per country, top 3 eligible, explainable breakdown, source links |
| Reports | FR-REP-01..04 | Versioned drafts, confirmation + version check on release, customer sees released only |
| Reviewer accounts | FR-USR-01..02 | Create, activate/deactivate |
| Audit | FR-AUD-01..02 | Sensitive actions logged; owner can read log and per-application history |

## 2. Role permissions

| Action | Customer | Reviewer | Owner |
|---|:-:|:-:|:-:|
| Sign up | ✅ | ❌ (created by owner) | ❌ (seeded) |
| Own profile & applications | ✅ | – | – |
| Upload/remove documents (Draft, Info Requested) | own | – | – |
| Pay / cancel before payment | own | – | – |
| View released report | own | assigned | – |
| View customer data + documents | – | assigned | summary only, **no documents** |
| Verify / score / override / request info / reject / complete / release | – | assigned | – |
| Assign reviewers, configure scoring and fee, manage reviewers, audit log | – | – | ✅ |

## 3. Application workflow

```mermaid
stateDiagram-v2
    [*] --> draft : customer creates
    draft --> payment_pending : customer proceeds (complete answers + ≥1 document)
    payment_pending --> draft : customer edits
    payment_pending --> submitted : mock payment succeeds
    payment_pending --> payment_pending : payment fails (retry)
    draft --> cancelled : customer
    payment_pending --> cancelled : customer
    submitted --> under_review : owner assigns reviewer
    under_review --> info_requested : reviewer requests info
    info_requested --> under_review : customer resubmits
    under_review --> assessed : reviewer completes (draft report vN)
    assessed --> under_review : reviewer reopens (vN superseded)
    assessed --> report_released : reviewer confirms release of current vN
    under_review --> rejected : reviewer (reason)
    info_requested --> rejected : reviewer (reason)
    assessed --> rejected : reviewer (reason)
    report_released --> [*]
    cancelled --> [*]
    rejected --> [*]
```

Transition rules are enforced in `src/domain/workflow.js` (table of allowed `from → to` per role) and every change is a compare-and-set update (`WHERE id = ? AND status = ?`) so a stale page cannot move an application twice.

## 4. Data captured per category and validation

| Field | Type / range | Skilled | Study | Family | Business |
|---|---|:-:|:-:|:-:|:-:|
| Highest education | select 0–5 (below Matric … PhD) | ✅ | ✅ | | ✅ |
| Work experience (years) | integer 0–50 | ✅ | | | ✅ |
| English band (IELTS or equivalent) | 0–9 step 0.5 | ✅ | ✅ | ✅ | ✅ |
| Age | integer 16–80 | ✅ | ✅ | ✅ | |
| Available funds (PKR lakh) | integer 0–100,000 | ✅ | ✅ | ✅ | ✅ |
| Job offer | Yes/No | ✅ | | | |
| Admission letter | Yes/No | | ✅ | | |
| Family sponsor | None / Sibling-other / Parent / Spouse | | | ✅ | |
| Investment (PKR lakh) | integer 0–1,000,000 | | | | ✅ |

Other validation:

| Input | Rule |
|---|---|
| Email | valid format, ≤ 254 chars, unique (case-insensitive) |
| Password | 8–128 chars, confirmation must match |
| Full name | 1–100 chars |
| Phone | `03` + 9 digits |
| CNIC | `#####-#######-#` |
| Date of birth | valid date, not in the future |
| Dependents | 0–20 |
| Document | PDF/JPG/PNG, content signature must match, ≤ 5 MB, ≤ 20 per application |
| Information request / rejection reason / override reason | ≥ 5 characters |
| Reviewer comments | ≥ 10 characters |
| Fee | integer PKR 100 – 1,000,000 |
| Threshold | 0–100 |
| Weight | > 0 and ≤ 10 |
| Bands | JSON array; each band has numeric `points` 0–1000, optional numeric `min`/`max`, `min ≤ max` |
| Source link | must start with `https://`; "verified" requires link + checked date (YYYY-MM-DD) |

## 5. Scoring specification

1. **Suggested points** for a criterion = points of the first band whose inclusive `[min, max]` contains the customer's value; 0 if no band matches or the value is missing.
2. **Final points** = suggested points unless the reviewer changes them (0 ≤ final ≤ max band points; reason required).
3. A criterion contributes its final points only if the reviewer ticks **verified** (BR-14).
4. **Pathway %** = Σ(points × weight) / Σ(max × weight) × 100, rounded to 1 decimal.
5. **Eligible** when % ≥ threshold. **Top 3** = eligible sorted by % descending, ties by country name. Never padded.
6. Suggestions refresh automatically if the customer changes answers during an information request; overridden criteria keep the reviewer's value.

Worked example (also an automated test): Germany – Skilled work sample rules, customer with Master's (22/25 × 1.5), 6 years (15/20), IELTS 7.5 (20/25 × 0.5), age 27 (20/20), no job offer (0/15), 20 lakh (6/10) → 84 / 115 = **73.0 %**.

## 6. Business rules
BR-01 … BR-22 are defined in [`docs/SRS.md` §A7](docs/SRS.md#a7-business-rules).

## 7. User stories
US-01 … US-14 are in [`docs/SRS.md` §B5](docs/SRS.md#b5-user-stories).

## 8. Acceptance criteria
AC-01 … AC-23 (Given/When/Then) are in [`docs/SRS.md` Part D](docs/SRS.md#part-d--acceptance-criteria). Each maps to an automated test in [`test-results.md`](test-results.md).

## 9. Non-functional specification

| Area | Specification |
|---|---|
| Security | scrypt hashes; random 256-bit session tokens in HttpOnly SameSite cookies; CSRF tokens on all POSTs; CSP without inline scripts; X-Frame-Options DENY; parameterized SQL; escaped templates; secrets only in `.env` |
| Privacy | Documents stored outside web root with random names; access limited to owner customer and assigned reviewer; document views logged; owner sees summaries only |
| Performance | < 1 s page response for ~1,000 applications on a laptop |
| Reliability | Transactions for multi-row changes; compare-and-set status updates; released reports immutable |
| Maintainability | Domain logic in pure modules with unit tests; 3 runtime dependencies |
| Usability / accessibility | Labelled inputs, visible focus, error messages next to fields, status badges, responsive layout |
| Data integrity | CHECK/UNIQUE/FK constraints; versioned rules and reports |
| Backup | Copy `data/app.db` and `uploads/` |
