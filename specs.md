# Specs – RPAP

> Derived from the **FRD v1.0** (functional requirements, workflow, business rules) and the **SRS v1.0** (non-functional requirements, interfaces, data, failure behaviour) in `docs/requirements/`. Each row shows the requirement and its **implementation status in this release**.
>
> Status: ✅ Implemented · 🟡 Partly implemented (difference noted) · ❌ Not implemented in this release

## 1. Roles and permissions (FRD §2, SRS §8) – enforced on the server
| Capability | Customer | Reviewer | Business Owner | Status |
|---|---|---|---|:-:|
| Sign up publicly | Yes | No (created by Owner) | No (seeded) | ✅ |
| Create/edit own applications | Yes | No | No | ✅ |
| Pay assessment fee | Yes | No | No | ✅ |
| View applications | Own only | Assigned cases | Read-only, all | ✅ |
| Score, adjust, approve | No | Yes | No | ✅ |
| Request AI draft | No | Yes | No | ❌ (optional module) |
| Edit score configuration | No | No (read active) | Yes | ✅ |
| Manage reviewer accounts | No | No | Yes | ✅ |
| View released report | Own only | Yes | Yes | ✅ |
| Audit log | Denied | Denied | Read | ✅ |

## 2. Application lifecycle (FRD §3)
The FRD defines 9 statuses: **Draft → Payment Pending → Submitted → Validation → Scored → Under Review → Approved → Released**, with **Information Requested** as the loop.

Implementation (🟡). The same gates, with some steps merged:

| FRD status | Implemented as |
|---|---|
| Draft | `draft` |
| Payment Pending | `payment_pending` (the customer moves here once the form and documents are complete) |
| Submitted | `submitted`, after a confirmed (mock) payment |
| Validation | Done **before** payment: incomplete forms or missing documents cannot reach payment |
| Scored | The system suggests scores automatically when the reviewer opens the case |
| Under Review | `under_review` (assigned reviewer only) |
| Information Requested | `info_requested` ↔ `under_review` |
| Approved | `assessed` (reviewer completed the assessment; draft report) |
| Released | `report_released`, which needs a reviewer confirmation tick |

Extra statuses: `cancelled` (customer withdraws before payment) and `rejected` (reviewer, with a reason).

## 3. Functional requirements
### M1 – Authentication and accounts (AUTH)
| ID | Requirement | Pri | Status |
|---|---|:-:|:-:|
| FR-AUTH-01 | Visitor signs up as Customer with full name, email, password | M | ✅ |
| FR-AUTH-02 | Reject a signup with an already registered email | M | ✅ |
| FR-AUTH-03 | Login with email/password and route to the role's dashboard | M | ✅ |
| FR-AUTH-04 | Exactly three fixed roles, one per user | M | ✅ |
| FR-AUTH-05 | Owner creates, deactivates and reactivates Reviewer accounts | M | ✅ |
| FR-AUTH-06 | Logout; end idle sessions after 30 min | M | 🟡 logout ✅; sessions expire after 8 h, not 30 min idle |
| FR-AUTH-07 | Password reset by emailed one-time link | S | ❌ |

### M2 – Dashboards (DASH)
| ID | Requirement | Pri | Status |
|---|---|:-:|:-:|
| FR-DASH-01 | Customer dashboard lists applications with status, payment state, last update, link | M | 🟡 status and link ✅ |
| FR-DASH-02 | Customer status counts and "New application" action | M | 🟡 action ✅, per-status counts not shown |
| FR-DASH-03 | Owner: released, in process, awaiting payment, revenue | M | ✅ |
| FR-DASH-04 | Owner: workload per reviewer, average turnaround | S | ❌ |
| FR-DASH-05 | Reviewer: queue, my cases, completed this month | M | 🟡 assigned cases shown; the Owner assigns cases (no shared queue) |

### M3 – Customer applications (APP)
| ID | Requirement | Pri | Status |
|---|---|:-:|:-:|
| FR-APP-01 | Multiple applications, each with own profile data, documents, payment, report | M | ✅ |
| FR-APP-02 | Capture personal details, age, marital status, education, experience, language, funds, target pathway | M | 🟡 captured per category; preferred regions not captured |
| FR-APP-03 | Save Draft and continue later | M | ✅ |
| FR-APP-04 | View details, status history and reviewer messages | M | ✅ |
| FR-APP-05 | Edit only in Draft or Information Requested | M | ✅ |
| FR-APP-06 | Withdraw before Under Review | C | 🟡 cancel allowed before payment only |

### M4 – Payment (PAY)
| ID | Requirement | Pri | Status |
|---|---|:-:|:-:|
| FR-PAY-01 | Charge fee via external gateway (sandbox) | M | 🟡 built-in **mock** gateway (JazzCash/Easypaisa/card simulated) |
| FR-PAY-02 | Submitted only after verified success confirmation | M | 🟡 server-side mock confirmation; no signed webhook |
| FR-PAY-03 | Record txn id, amount, currency, time, outcome | M | ✅ (amount in PKR) |
| FR-PAY-04 | Failed payment stays Payment Pending; retry allowed | M | ✅ |
| FR-PAY-05 | Download payment receipt | S | ❌ |

### M5 – Documents (DOC)
| ID | Requirement | Pri | Status |
|---|---|:-:|:-:|
| FR-DOC-01 | Upload passport, degree, transcripts, language test, experience letters, bank statement | M | ✅ |
| FR-DOC-02 | PDF/JPG/PNG, max 10 MB, 20 files per application | M | 🟡 types, content check and 20 files ✅; size limit is **5 MB** |
| FR-DOC-03 | Type, upload date, verification status per document | M | 🟡 type and date ✅; verification is recorded per scoring criterion |
| FR-DOC-04 | Reviewer views, verifies or rejects a document with a reason | M | 🟡 view and verify (via criteria) ✅; per-document reject ❌ |
| FR-DOC-05 | Customer replaces a rejected document | M | 🟡 replace possible while in Information Requested |

### M6 – Validation (VAL)
| ID | Requirement | Pri | Status |
|---|---|:-:|:-:|
| FR-VAL-01 | Check mandatory fields and required documents | M | ✅ (before payment) |
| FR-VAL-02 | Field rules (ranges, email, funds ≥ 0) | M | ✅ |
| FR-VAL-03 | Failed checks → Information Requested with issue list | M | 🟡 errors shown inline; the application cannot proceed until fixed |
| FR-VAL-04 | Reviewer requests more information with a message | M | ✅ |

### M7 – Research and scoring (SCORE)
| ID | Requirement | Pri | Status |
|---|---|:-:|:-:|
| FR-SCORE-01 | Use only permitted research (configured pathway data with source links) | M | ✅ source link, retrieved date, verification status per pathway |
| FR-SCORE-02 | Score each destination-pathway with the active configuration | M | ✅ |
| FR-SCORE-03 | Knockout rules → Not Eligible | M | ❌ threshold only |
| FR-SCORE-04 | Rank destinations, prepare top 3 | M | ✅ |
| FR-SCORE-05 | Store the configuration version with every score | M | ✅ pathway version saved in the report snapshot |

### M8 – Reviewer assessment (REV)
| ID | Requirement | Pri | Status |
|---|---|:-:|:-:|
| FR-REV-01 | Case view: profile, documents, validation, per-criterion scores, top 3 | M | ✅ |
| FR-REV-02 | Adjust a score only with written justification; recalc | M | ✅ |
| FR-REV-03 | Assessment notes and recommendation summary | M | ✅ overall comments |
| FR-REV-04 | Approve, or return for more information | M | ✅ |
| FR-REV-05 | Case locked to one reviewer | S | ✅ only the assigned reviewer can act |

### M9 – Score configuration (CONF)
| ID | Requirement | Pri | Status |
|---|---|:-:|:-:|
| FR-CONF-01 | Criteria with name, weight and points table | M | ✅ (configurable weight and points bands) |
| FR-CONF-02 | Per-pathway thresholds and knockout rules | M | 🟡 thresholds ✅, knockouts ❌ |
| FR-CONF-03 | Weights must total 100 before activation | M | ❌ (the formula normalises weights instead) |
| FR-CONF-04 | Saving creates a new version; one active | M | 🟡 each save increments the pathway version and is audited |
| FR-CONF-05 | Manage destinations, pathways, source links | C | 🟡 edit ✅, add new ❌ |
| FR-CONF-06 | Preview a configuration on a sample profile | C | ❌ |

### M10 – Reports, AI, notifications, audit
| ID | Requirement | Pri | Status |
|---|---|:-:|:-:|
| FR-REP-01 | Report: top 3, scores, rationale, next steps, sources, no-filing disclaimer | M | ✅ |
| FR-REP-02 | View online and download as PDF | M | 🟡 online ✅; PDF via browser print |
| FR-AI-01…03 | AI draft on request, labelled, advisory only | C | ❌ optional, deferred |
| FR-NOTIF-01 | Email on payment, info request, release | S | ❌ (status shown in-app) |
| FR-AUD-01 | Audit log of logins, status changes, adjustments, config changes, approvals | M | ✅ |

## 4. Business rules (FRD §5)
| Rule | Status |
|---|:-:|
| **BR-F-1** Score(p) = Σ(weightᵢ × pointsᵢ / 10), giving 0–100 | 🟡 Implemented as Σ(points × weight) / Σ(max × weight) × 100. With weights totalling 100 and max points 10 this gives the **same value** (AC-21 example = 65.0, verified). |
| **BR-F-2** Ranking by best pathway score; ties by language points, then alphabetically | 🟡 ties broken alphabetically by country |
| **BR-F-3** Fewer than 3 eligible → still list 3, labelled "Below threshold" | ❌ the current release lists only eligible destinations (D-011) |
| **BR-F-4** Only Approved, set by a Reviewer, triggers release | ✅ |
| **BR-F-5** Edit lock from Submitted, except Information Requested | ✅ |
| **BR-F-6** Released report shows its configuration version | ✅ the report is a frozen snapshot |
| BR-1 … BR-5 (BRD) | ✅ BR-1, BR-2, BR-3, BR-5 · BR-4 n/a (no AI) |

## 5. Non-functional requirements (SRS §7)
| ID | Requirement | Status |
|---|---|:-:|
| NFR-PERF-01 | 95% responses < 2 s at 100 users | ⏳ not load-tested |
| NFR-PERF-02 | Scoring < 5 s | ✅ (milliseconds in tests) |
| NFR-PERF-03 | AI draft < 60 s | n/a |
| NFR-SEC-01 | Salted hashes, min 8 chars with letter and digit | 🟡 salted **scrypt** (not bcrypt/Argon2); min 8 chars |
| NFR-SEC-02 | HTTPS only | ✅ on Vercel; local demo is HTTP |
| NFR-SEC-03 | Server-side role and ownership checks (403/404) | ✅ |
| NFR-SEC-04 | Lock account after 5 failed logins in 15 min | ❌ |
| NFR-SEC-05 | Upload type/size checks; 10-minute document links | 🟡 checks ✅; documents served via authorised route, not expiring links |
| NFR-SEC-06 | Secrets only in environment config | ✅ |
| NFR-PRIV-01 | Consent at signup; minimal data | 🟡 minimal data; no consent checkbox |
| NFR-AUD-01 | Log status changes, adjustments, config, approvals; read-only | ✅ |
| NFR-REL-01 | Idempotent payment confirmation | ✅ compare-and-set status update; cannot pay twice |
| NFR-AVL-01 | 99% availability, daily backup | 🟡 Vercel hosting; demo database is temporary |
| NFR-USE-01 | New customer completes in < 15 min; WCAG AA | ⏳ not measured |
| NFR-MNT-01 | Git; tests for scoring and access ≥ 70% line coverage | ✅ 99% line coverage measured |
| NFR-PORT-01 | Latest Chrome, Edge, Firefox, Safari | ⏳ not tested |

## 6. Interfaces (SRS §5)
| ID | Interface | Implementation |
|---|---|---|
| IF-01 | UI | Server-rendered pages, role navigation, inline field errors, user and role shown in the header |
| IF-02 | Payment gateway | Mock gateway in-app (sandbox stand-in) |
| IF-03 | Email | Not implemented |
| IF-04 | AI / LLM | Not implemented |
| IF-05 | API | HTML form endpoints over HTTPS; session cookie; every route checks role and ownership |
| IF-06 | PDF | Browser print-to-PDF of the report page |

## 7. Data (SRS §6)
| SRS entity | Table(s) |
|---|---|
| User | `users`, `customer_profiles`, `sessions` |
| Application | `applications` |
| Document | `documents` |
| Payment | `payments` |
| Destination / Pathway | `countries`, `categories`, `pathways` (threshold, source_url, retrieved_at, verification_status, version) |
| ScoreConfig | `criteria` (name, weight, bands) |
| Assessment | `criterion_scores`, plus reviewer and notes on `applications` |
| Report | `reports` (versioned JSON snapshot) |
| AIDraft | — |
| AuditLog | `audit_log` |

## 8. Failure behaviour (SRS §9)
| Situation | Behaviour | Status |
|---|---|:-:|
| Payment fails | Stays Payment Pending, retry shown | ✅ |
| Duplicate confirmation | Ignored (status compare-and-set) | ✅ |
| Invalid upload | Rejected with reason, other files kept | ✅ |
| Unauthorised access | 404 | ✅ (attempt not separately logged) |
| Session expired | Redirect to login | ✅ |
| Email/AI failures | n/a | — |
