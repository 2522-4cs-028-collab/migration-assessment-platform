> **Superseded:** the submitted requirements are the team's RPAP **BRD, FRD and SRS v1.0** in `docs/requirements/`. This earlier working draft is kept for history only.

# Software Requirements Specification (SRS)
## Migration Assessment and Relocation Recommendation Platform

| | |
|---|---|
| **Document version** | 1.0 |
| **Date** | 15 December 2026 |
| **Course** | Software Engineering (team project, 4 members) |
| **Process** | AWS AI-Driven Development Life Cycle (AI-DLC): AI proposes, people validate |
| **Status** | Approved by Product Owner for release 1.0 |
| **Related artifacts** | `intent.md`, `specs.md`, `design.md`, `tasks.md`, `test-results.md`, `release-checklist.md`, `docs/decision-log.md` |

### Revision history

| Version | Date | Change | Author |
|---|---|---|---|
| 0.1 | 2026-12-15 | Requirements interview and decision log (D-001 to D-013) | Team (Member 1, BA) with AI assistance |
| 1.0 | 2026-12-15 | Full SRS aligned with implemented release 1.0 | Team with AI assistance |

---

## 1. Introduction

### 1.1 Purpose
This SRS describes what the Migration Assessment Platform must do and the qualities it must have. It is written for the project team, the course instructor and any stakeholder who needs to understand, build, test or accept the system. Part A is the **Business Requirements Document (BRD)**, Part B is the **Functional Requirements Document (FRD)**, Part C covers **non-functional requirements**, and Part D holds the **acceptance criteria**.

### 1.2 Scope
A web application in which customers in Pakistan pay for a **preliminary migration assessment**. They submit profile information and supporting documents for one migration category. The system calculates scores against configurable criteria for seven destination countries, a human reviewer verifies the evidence and scores, and the reviewer approves and releases a report recommending up to **three best relocation destinations** with an explanation.

**Out of scope:** filing visa applications, representation before immigration authorities, real payment processing, and any guarantee of immigration outcomes.

### 1.3 Definitions

| Term | Meaning |
|---|---|
| **Customer** | A person who registers to get an assessment |
| **Reviewer / Assessor** | Staff member who verifies evidence, scores, and approves the release of reports. The brief's "authorized assessor" |
| **Business Owner** | Runs the consultancy: configures scoring, fees and reviewers, and monitors the business |
| **Application** | One paid assessment request for one migration category |
| **Category** | Skilled work, Study, Family/Spouse, or Business/Investment |
| **Pathway** | One category in one country (e.g. Canada – Study). 7 × 4 = 28 pathways |
| **Criterion** | One scored factor of a pathway (e.g. English proficiency) |
| **Band** | A value range that gives a number of points (e.g. IELTS ≥ 7 → 20 points) |
| **Weight** | Multiplier applied to a criterion's points |
| **Threshold** | Minimum percentage a pathway needs for the country to be eligible |
| **Suggested score** | Points the system calculates from the customer's answers |
| **Final score** | Points after reviewer verification (and any justified override) |
| **Report** | Versioned assessment result. Draft → Released (or Superseded) |
| **Audit log** | Append-only record of sensitive actions (who, what, when) |

### 1.4 References
- Assignment brief (course instructor) – condensed in `docs/assignment-requirements.md`
- Decision log – `docs/decision-log.md`
- AWS, *AI-Driven Development Life Cycle: Reimagining Software Engineering* (2025)

---

# PART A — BUSINESS REQUIREMENTS DOCUMENT (BRD)

## A1. Business background
Many people in Pakistan want to work, study, join family or invest abroad, but they do not know which country suits their profile. Free online "points calculators" are scattered, cover one country at a time, and do not check documents. A consultancy wants to sell a **paid, human-reviewed assessment** that compares several destinations at once and explains the result.

## A2. Problem statement
Prospective migrants cannot easily and reliably compare their chances across countries. Consultancies that do this by hand use spreadsheets, apply rules inconsistently, cannot show customers why a recommendation was made, and keep no audit trail of who decided what.

## A3. Business objectives

| ID | Objective | Measure |
|---|---|---|
| BO-1 | Sell assessments online | Customer can register, apply and pay without staff help |
| BO-2 | Consistent, explainable results | Every recommendation shows a per-criterion breakdown; the same inputs give the same suggested score |
| BO-3 | Human accountability | 100 % of released reports are approved by an assigned reviewer (audit log) |
| BO-4 | Business visibility | Owner sees done / in-process / rejected counts and revenue on one dashboard |
| BO-5 | Adaptable rules | Owner can change criteria, weights, thresholds and fee without code changes |
| BO-6 | Protect customer data | No customer can access another customer's data or documents |

## A4. Stakeholders

| Stakeholder | Interest |
|---|---|
| Customers (Pakistan-based applicants) | Clear, trustworthy recommendation for a fair fee |
| Business Owner (consultancy) | Revenue, quality, control of rules and staff |
| Reviewers / Assessors | Efficient tools to verify evidence and score |
| Course instructor | Complete SE artifacts and a working demo |
| Project team (4 members) | Deliver on time with clear responsibilities |

## A5. Target users
Pakistan-based adults (16–80) considering migration for work, study, family or business. Typical customers use a phone or laptop, have basic computer skills, and use English for official documents.

## A6. Business scope

**In scope (release 1.0)**
1. Email/password signup and login
2. Fixed roles: Customer, Business Owner, Reviewer
3. Role-specific dashboards
4. Customer profile; multiple applications per customer (one category each)
5. Supporting document upload and private access
6. Fixed fee per application with **mock** payment (JazzCash / Easypaisa / card)
7. Reviewer workspace: view data and documents, request information, verify, score, override with reason, reject
8. Business Owner score configuration (criteria bands, weights, thresholds, verification status, sources) and fee
9. Recommendation engine: top 3 destinations among 7 countries, explainable
10. Report generation with versions, reviewer approval and release
11. Reviewer account management; audit log

**Out of scope**
- Filing or submitting visa applications; legal representation
- Real payment gateway; refunds
- Researched official criteria for all pathways (release 1.0 ships illustrative sample rules – D-015)
- Optional AI draft-assessment agent (A-08) – deferred (D-015)
- Email/SMS notifications; password reset by email
- Customers outside Pakistan; Urdu user interface

## A7. Business rules

| ID | Rule | Source |
|---|---|---|
| BR-01 | Public signup creates **Customer** accounts only. Reviewer accounts are created by the Business Owner; the Owner account is created at installation | A-02 |
| BR-02 | Supported destinations: Canada, Australia, United Kingdom, Germany, New Zealand, United States, Italy | D-002 |
| BR-03 | Categories: Skilled work, Study, Family/Spouse, Business/Investment. Each application covers exactly one category | D-003, D-011 |
| BR-04 | A customer must complete the profile before creating an application | Data quality |
| BR-05 | A fixed fee per application, set by the Business Owner, is captured when the application moves to payment | D-007 |
| BR-06 | Payment is made after the answers are complete and at least one document is uploaded. Review does not start until payment succeeds | D-007 |
| BR-07 | A failed payment leaves the application in Payment Pending; the customer may retry | D-012 |
| BR-08 | A customer may cancel only before payment | D-012 |
| BR-09 | After payment the customer cannot edit, except while the reviewer has requested information | D-012 |
| BR-10 | The Business Owner assigns each paid application to one active reviewer | D-012 |
| BR-11 | Only the assigned reviewer can view the customer's documents, score, request information, reject or release. The Business Owner cannot download documents | Privacy |
| BR-12 | The system suggests points per criterion from configured bands; the reviewer verifies each criterion | D-010 |
| BR-13 | Changing a suggested score requires a written reason (≥ 5 characters) and is audit-logged | D-010 |
| BR-14 | Unverified criteria earn 0 points in the final result | D-010 |
| BR-15 | Pathway % = Σ(points × weight) / Σ(max points × weight) × 100, rounded to 1 decimal | D-010 |
| BR-16 | A country is eligible when its % ≥ pathway threshold. Top 3 = eligible countries by % (ties by country name). Fewer than 3 are shown if fewer qualify | D-011 |
| BR-17 | Rejection requires a reason shown to the customer | D-012 |
| BR-18 | A report is released only by the assigned reviewer, only from Assessed status, only with explicit confirmation, and only for the current draft version | D-009 |
| BR-19 | Released reports are immutable. New circumstances need a new application | D-012 |
| BR-20 | Every report states it is preliminary, not legal advice, and no visa guarantee | Safety |
| BR-21 | Each pathway records its verification status, source link, checked date and version. Sample rules are clearly labelled "not official" | D-004, D-015 |
| BR-22 | A pathway can only be marked "verified" with a source link and a checked date | D-004 |

## A8. Business workflow

```
Customer: Sign up → Profile → New application (choose category) → Answers + Documents
        → Proceed to payment → Pay (mock) ──fail──▶ retry
                                  │success
Owner:                         Assign reviewer
Reviewer:                      Review data & documents ──▶ Request info ──▶ Customer fixes & resubmits
                               Verify & score (override with reason)        (back to review)
                               Complete assessment → Draft report ──▶ Reopen (optional)
                               Approve & release (confirm)            or Reject (reason)
Customer:                      View released report (top 3 + explanation)
```

## A9. Assumptions
1. Customers provide truthful information; reviewers verify against documents.
2. Scoring rules shipped in release 1.0 are illustrative and will be replaced with verified rules by the Business Owner before commercial use.
3. A single consultancy (one Business Owner) uses the system.
4. Users have a modern browser and an internet connection.
5. Demo data is synthetic; no real customer documents are used.

## A10. Constraints
- Deadline: same-day delivery (15 Dec 2026) for the university submission
- Team of 4 students; AI-assisted development under the AI-DLC process
- No budget for paid services: mock payment, local SQLite database, no cloud AI
- Must run on a standard Windows/Linux/Mac laptop with Node.js ≥ 22.5

## A11. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Customers treat results as official eligibility | Legal and reputational | Disclaimers on every report; "sample rules – not official" labels; verification status per pathway |
| Immigration rules change | Wrong advice | Versioned rules with source and checked date; Owner can edit without code |
| Data leak of passports/CNIC | Severe | Server-side authorization, private storage, random file names, no document access for non-assigned staff, audit of document views |
| Reviewer bias / errors | Inconsistent results | System-suggested scores, mandatory override reasons, audit trail |
| Deadline pressure | Missing features | AI agent and researched rules deferred and documented as known limitations |

## A12. Success criteria
1. All mandatory modules A-01 to A-07 of the brief work end to end in a demo.
2. All automated tests pass (see `test-results.md`).
3. No access-control test fails (customer isolation, reviewer assignment, role guards).
4. Instructor can follow the six repository artifacts and trace each requirement to code and tests.

---

# PART B — FUNCTIONAL REQUIREMENTS DOCUMENT (FRD)

Priority: **M** = Must (release 1.0), **S** = Should, **C** = Could/future. Status: ✅ implemented, ⏸ deferred.

## B1. Actors and permissions

| Capability | Customer | Reviewer | Business Owner |
|---|:-:|:-:|:-:|
| Sign up (public) | ✅ | – | – |
| Log in / log out | ✅ | ✅ | ✅ |
| Manage own profile | ✅ | – | – |
| Create / edit own applications (Draft, Info Requested) | ✅ | – | – |
| Upload / remove own documents (Draft, Info Requested) | ✅ | – | – |
| Pay (mock) / cancel before payment | ✅ | – | – |
| View own released report | ✅ | – | – |
| View list of assigned applications | – | ✅ | – |
| View customer data and documents of **assigned** applications | – | ✅ | – |
| Request information / reject / score / override / complete / reopen / release | – | ✅ (assigned only) | – |
| View all applications (summary) and statistics | – | – | ✅ |
| Download customer documents | own only | assigned only | ❌ |
| Assign / reassign reviewers | – | – | ✅ |
| Configure fee, pathways, criteria, thresholds | – | – | ✅ |
| Create / deactivate reviewer accounts | – | – | ✅ |
| View audit log | – | – | ✅ |

## B2. Functional requirements

### Authentication and authorization (FR-AUTH)
| ID | Requirement | Pri | Status | Brief |
|---|---|:-:|:-:|---|
| FR-AUTH-01 | The system shall let a visitor create a Customer account with full name, email and password (≥ 8 chars, confirmed) | M | ✅ | A-01 |
| FR-AUTH-02 | Emails shall be unique, case-insensitive | M | ✅ | A-01 |
| FR-AUTH-03 | The system shall authenticate with email and password and start a server-side session (8 h) | M | ✅ | A-01 |
| FR-AUTH-04 | Wrong email or password shall give one generic error message | M | ✅ | A-01 |
| FR-AUTH-05 | Users shall be able to log out, which ends the session | M | ✅ | A-01 |
| FR-AUTH-06 | Every page and action shall check the user's role on the server; wrong role → 403, not logged in → login page | M | ✅ | A-02 |
| FR-AUTH-07 | Deactivated users shall not be able to log in, and their sessions end | M | ✅ | A-02 |
| FR-AUTH-08 | Password reset by email | C | ⏸ | – |

### Dashboards (FR-DASH)
| ID | Requirement | Pri | Status | Brief |
|---|---|:-:|:-:|---|
| FR-DASH-01 | Customer dashboard shall list own applications with status and counts (total, in review, needing action, reports ready) | M | ✅ | A-03 |
| FR-DASH-02 | Reviewer dashboard shall list assigned applications with counts (to review, waiting for customer, awaiting release, released) | M | ✅ | A-03 |
| FR-DASH-03 | Owner dashboard shall show customers, total applications, **completed (released)**, **in process**, waiting for reviewer, unpaid, rejected, and paid revenue (mock) | M | ✅ | A-03 |
| FR-DASH-04 | Owner dashboard shall show paid applications per category and allow filtering applications by status | S | ✅ | A-03 |

### Customer profile (FR-PROF)
| ID | Requirement | Pri | Status |
|---|---|:-:|:-:|
| FR-PROF-01 | Customer shall maintain mobile number (03XXXXXXXXX), CNIC (XXXXX-XXXXXXX-X), date of birth, city, marital status, dependents | M | ✅ |
| FR-PROF-02 | A complete profile shall be required before creating an application | M | ✅ |

### Applications (FR-APP)
| ID | Requirement | Pri | Status | Brief |
|---|---|:-:|:-:|---|
| FR-APP-01 | Customer shall create any number of applications, each for one category | M | ✅ | A-04 |
| FR-APP-02 | The form shall ask only the fields of the chosen category (see `specs.md` §4) with range validation | M | ✅ | A-05, B-03 |
| FR-APP-03 | Answers can be saved partially while in Draft | M | ✅ | A-05 |
| FR-APP-04 | Proceeding to payment requires all answers and ≥ 1 document | M | ✅ | B-06 |
| FR-APP-05 | Customer can return from Payment Pending to Draft to edit | S | ✅ | – |
| FR-APP-06 | Customer can cancel in Draft or Payment Pending | M | ✅ | – |
| FR-APP-07 | Customer shall see the reviewer's information request and resubmit after changes | M | ✅ | B-06 |
| FR-APP-08 | Customer shall see the rejection reason | M | ✅ | – |

### Documents (FR-DOC)
| ID | Requirement | Pri | Status | Brief |
|---|---|:-:|:-:|---|
| FR-DOC-01 | Customer shall upload PDF, JPG or PNG files up to 5 MB, with a document type, in Draft or Info Requested | M | ✅ | B-05 |
| FR-DOC-02 | The system shall check file content (magic number), not only the extension | M | ✅ | B-05 |
| FR-DOC-03 | Files shall be stored outside the public web folder with random names | M | ✅ | B-05 |
| FR-DOC-04 | Only the owning customer and the assigned reviewer can open a document; each view is audit-logged | M | ✅ | B-05 |
| FR-DOC-05 | At most 20 documents per application; customer may remove documents while editable | S | ✅ | – |

### Payment (FR-PAY)
| ID | Requirement | Pri | Status | Brief |
|---|---|:-:|:-:|---|
| FR-PAY-01 | The fee shall be captured on the application when it moves to payment | M | ✅ | B-02 |
| FR-PAY-02 | Mock checkout with JazzCash / Easypaisa / card and a simulated success/failure result; no card data is collected | M | ✅ | B-04 |
| FR-PAY-03 | Every attempt is recorded with a unique reference; success moves the application to Submitted | M | ✅ | B-04 |
| FR-PAY-04 | Paying twice or paying a non-pending application is refused | M | ✅ | B-04 |
| FR-PAY-05 | Real gateway integration and refunds | C | ⏸ | – |

### Reviewer assessment (FR-REV)
| ID | Requirement | Pri | Status | Brief |
|---|---|:-:|:-:|---|
| FR-REV-01 | Owner assigns/reassigns paid in-process applications to active reviewers; first assignment → Under Review | M | ✅ | A-06 |
| FR-REV-02 | Reviewer sees profile, answers, documents, and per-country scoring tables | M | ✅ | A-06 |
| FR-REV-03 | Reviewer can request information with a note (≥ 5 chars) | M | ✅ | B-06 |
| FR-REV-04 | Reviewer marks each criterion verified/unverified and may change points within 0..max with a reason | M | ✅ | A-06 |
| FR-REV-05 | Reviewer completes the assessment with comments (≥ 10 chars), creating a draft report version | M | ✅ | A-06 |
| FR-REV-06 | Reviewer can reopen an assessed application; the draft is superseded | S | ✅ | – |
| FR-REV-07 | Reviewer can reject with a reason in Under Review, Info Requested or Assessed | M | ✅ | – |

### Scoring configuration (FR-CFG)
| ID | Requirement | Pri | Status | Brief |
|---|---|:-:|:-:|---|
| FR-CFG-01 | Owner can view all 28 pathways grouped by category with threshold, status, active flag and version | M | ✅ | A-07 |
| FR-CFG-02 | Owner can edit threshold (0–100), active flag, verification status, source link (https), checked date, note | M | ✅ | A-07 |
| FR-CFG-03 | Owner can edit each criterion's weight (0 < w ≤ 10) and bands (validated JSON) | M | ✅ | A-07 |
| FR-CFG-04 | Each save increments the pathway version and audit-logs before/after values | M | ✅ | A-07 |
| FR-CFG-05 | Owner can set the fee (PKR 100 – 1,000,000) | M | ✅ | B-02 |
| FR-CFG-06 | Owner can add new countries/categories/criteria from the UI | C | ⏸ | – |

### Recommendation engine (FR-REC)
| ID | Requirement | Pri | Status | Brief |
|---|---|:-:|:-:|---|
| FR-REC-01 | For the application's category, compute suggested points for every criterion of every active pathway from the customer's answers | M | ✅ | B-08 |
| FR-REC-02 | Compute final % per country (BR-14, BR-15) and rank the top 3 eligible (BR-16) | M | ✅ | B-01 |
| FR-REC-03 | Show the breakdown (value, points/max, weight, verified, override reason) for each country | M | ✅ | B-01 |
| FR-REC-04 | Link each pathway to its official source and show whether its rules are verified | M | ✅ | B-07 |

### Reports and approval (FR-REP)
| ID | Requirement | Pri | Status | Brief |
|---|---|:-:|:-:|---|
| FR-REP-01 | Completing an assessment freezes the results into a versioned draft report | M | ✅ | B-09 |
| FR-REP-02 | Reviewer previews the draft; release needs a ticked confirmation and the current version number | M | ✅ | B-09 |
| FR-REP-03 | Customers can view the report only after release | M | ✅ | B-09 |
| FR-REP-04 | The report includes top destinations, reviewer comments, country breakdowns, sources and a disclaimer | M | ✅ | B-01 |
| FR-REP-05 | PDF export of the report | C | ⏸ (browser print can be used) | – |

### Reviewer management (FR-USR)
| ID | Requirement | Pri | Status |
|---|---|:-:|:-:|
| FR-USR-01 | Owner creates reviewer accounts (name, email, temporary password) | M | ✅ |
| FR-USR-02 | Owner deactivates/activates reviewers; deactivation ends their sessions | M | ✅ |

### Notifications (FR-NOT)
| ID | Requirement | Pri | Status |
|---|---|:-:|:-:|
| FR-NOT-01 | In-app status messages after every action and status badges on dashboards | M | ✅ |
| FR-NOT-02 | Email/SMS notifications on status changes | C | ⏸ |

### Audit (FR-AUD)
| ID | Requirement | Pri | Status |
|---|---|:-:|:-:|
| FR-AUD-01 | Record logins (and failures), account creation, profile changes, status changes, payments, document upload/view/delete, score reviews and overrides, configuration changes, report release | M | ✅ |
| FR-AUD-02 | Owner can view the audit log and per-application history | M | ✅ |

### Optional AI assistant (FR-AI)
| ID | Requirement | Pri | Status | Brief |
|---|---|:-:|:-:|---|
| FR-AI-01 | On reviewer request, an AI agent drafts an assessment from customer data, clearly labelled AI-generated, never auto-released | C | ⏸ deferred (D-015) | A-08 |

## B3. Application status definitions

| Status | Meaning | Who moves it next |
|---|---|---|
| Draft | Customer is filling in details and documents | Customer → Payment Pending / Cancelled |
| Payment Pending | Fee captured, waiting for payment | Payment success → Submitted; Customer → Draft / Cancelled |
| Submitted | Paid, waiting for reviewer assignment | Owner assigns → Under Review |
| Under Review | Reviewer verifying and scoring | Reviewer → Info Requested / Assessed / Rejected |
| Info Requested | Customer must fix data/documents | Customer → Under Review; Reviewer → Rejected |
| Assessed | Draft report ready for approval | Reviewer → Report Released / Under Review / Rejected |
| Report Released | Final; customer can read the report | – |
| Cancelled | Customer cancelled before payment | – |
| Rejected | Reviewer rejected with reason | – |

## B4. Use cases (summary)

| UC | Name | Actor | Main success scenario | Alternatives |
|---|---|---|---|---|
| UC-01 | Register | Visitor | Enter name/email/password → account created → logged in → profile page | Duplicate email; invalid input |
| UC-02 | Log in | Any | Enter email/password → role dashboard | Wrong credentials; deactivated |
| UC-03 | Submit assessment | Customer | Create application → answers → upload docs → pay → Submitted | Incomplete data; payment fails (retry); cancel |
| UC-04 | Assign reviewer | Owner | Select reviewer on dashboard → Under Review | No active reviewers |
| UC-05 | Assess application | Reviewer | Open → check docs → verify/override scores → complete with comments → draft report | Request info (UC-06); reject |
| UC-06 | Provide information | Customer | Read request → update answers/docs → resubmit | – |
| UC-07 | Release report | Reviewer | Preview → tick confirmation → release | Reopen; stale version refused |
| UC-08 | View report | Customer | Open released report → see top 3 and why | Not yet released → not found |
| UC-09 | Configure scoring | Owner | Open pathway → edit threshold/weights/bands/source → save (new version) | Invalid JSON/values → errors |
| UC-10 | Manage reviewers | Owner | Create account / deactivate | Duplicate email |

## B5. User stories
- **US-01** As a customer, I want to sign up with my email and password so that I can request an assessment.
- **US-02** As a customer, I want to submit several applications (e.g. Study and Skilled work) so that I can compare options.
- **US-03** As a customer, I want to upload my documents securely so that the reviewer can verify my information.
- **US-04** As a customer, I want to pay the fee online so that my application is reviewed.
- **US-05** As a customer, I want to see my application's status so that I know what is happening.
- **US-06** As a customer, I want to see my top three destinations and why they were chosen so that I can plan my next steps.
- **US-07** As a reviewer, I want to see the customer's data, documents and suggested scores together so that I can assess quickly.
- **US-08** As a reviewer, I want to adjust a score with a reason so that the result reflects the evidence and stays accountable.
- **US-09** As a reviewer, I want to ask the customer for missing information so that I don't have to reject incomplete applications.
- **US-10** As a reviewer, I want to approve the report before the customer sees it so that no unchecked result is released.
- **US-11** As a business owner, I want to see how many assessments are done and in process so that I can manage the business.
- **US-12** As a business owner, I want to configure scoring criteria, weights and thresholds so that results follow current rules without code changes.
- **US-13** As a business owner, I want to assign applications and manage reviewer accounts so that work is distributed.
- **US-14** As a business owner, I want an audit trail of score overrides and releases so that decisions can be checked.

## B6. Functional dependencies
Authentication → all modules. Profile → Applications. Applications + Documents → Payment. Payment → Reviewer assignment → Assessment. Scoring configuration → Recommendation engine → Report. Report draft → Approval → Customer report view.

---

# PART C — NON-FUNCTIONAL REQUIREMENTS

| ID | Category | Requirement | How it is met |
|---|---|---|---|
| NFR-SEC-01 | Security | Passwords stored only as salted scrypt hashes | `services/auth.js` |
| NFR-SEC-02 | Security | Session token 256-bit random, HttpOnly, SameSite=Lax cookie; Secure when HTTPS (`COOKIE_SECURE=1`); 8 h expiry | `app.js`, `auth.js` |
| NFR-SEC-03 | Security | CSRF token on every state-changing form, including uploads and login/signup | `app.js` |
| NFR-SEC-04 | Security | Server-side authorization on every route and object (ownership/assignment); unauthorized object access returns 404 | services + routes |
| NFR-SEC-05 | Security | Security headers: CSP (no inline script), X-Frame-Options DENY, nosniff, Referrer-Policy | `app.js` |
| NFR-SEC-06 | Security | All output HTML-escaped by templates; parameterized SQL only | EJS `<%= %>`, prepared statements |
| NFR-SEC-07 | Security | No secrets in the repository; configuration via `.env` (git-ignored) | `.gitignore`, `.env.example` |
| NFR-PRIV-01 | Privacy | Documents private to owner customer and assigned reviewer; views audit-logged | `applications.getDocumentFor` |
| NFR-PRIV-02 | Privacy | Demo uses synthetic data only | Test data, seed |
| NFR-PERF-01 | Performance | Pages respond in < 1 s for 1,000 applications on a laptop | SQLite indexes; single-process server |
| NFR-REL-01 | Reliability | Multi-step changes run in database transactions; status changes use compare-and-set to prevent double processing | `db.transaction`, `setStatus` |
| NFR-SCAL-01 | Scalability | Services are separated from routes so the DB can be moved to PostgreSQL later | Layered design |
| NFR-MAINT-01 | Maintainability | Domain logic (scoring, workflow, fields) is pure and unit-tested | `src/domain` |
| NFR-MAINT-02 | Maintainability | Three runtime dependencies only (express, ejs, multer) | `package.json` |
| NFR-USE-01 | Usability | Clear status badges, inline validation messages, next-step buttons per status | Views |
| NFR-ACC-01 | Accessibility | Labels for all inputs, visible focus outline, `role="alert"` for errors, responsive layout | Views, CSS |
| NFR-INT-01 | Data integrity | CHECK, UNIQUE and FOREIGN KEY constraints in the schema; released reports immutable | `db.js` |
| NFR-BAK-01 | Backup/recovery | Single-file database (`data/app.db`) and `uploads/` folder can be backed up by copying; restore by replacing both | README |

---

# PART D — ACCEPTANCE CRITERIA

Each criterion is verified by the automated test named in brackets (results in `test-results.md`).

**AC-01 Signup** — *Given* a visitor on the signup page, *when* they submit a new email, a name and a matching password of ≥ 8 characters, *then* a Customer account is created, the password is stored hashed, and they are logged in. [TC-AUTH-01, TC-AUTH-06]

**AC-02 Signup validation** — *Given* an existing email (any letter case) or an invalid email, short password or mismatched confirmation, *when* the form is submitted, *then* no account is created and the specific error is shown. [TC-AUTH-02, TC-AUTH-03]

**AC-03 Login** — *Given* a registered active user, *when* they enter correct credentials, *then* they reach their role's dashboard; *when* the email or password is wrong, *then* the same generic error is shown. [TC-AUTH-04, TC-AUTH-07]

**AC-04 Role guard** — *Given* a logged-in user of one role, *when* they open another role's page, *then* access is refused (403); anonymous users are sent to login. [TC-RBAC-01, TC-RBAC-02]

**AC-05 Customer isolation** — *Given* customers A and B, *when* A requests B's application, document, or tries to change it, *then* the system answers "not found" and nothing changes. [TC-RBAC-03, TC-RBAC-04]

**AC-06 Multiple applications** — *Given* a customer with a complete profile, *when* they create applications for two categories, *then* both appear on their dashboard. [TC-APP-01]

**AC-07 Answer validation** — *Given* a draft, *when* an answer is outside its allowed range or step, *then* it is not saved and the error names the field. [TC-APP-02]

**AC-08 Ready for payment** — *Given* a draft with missing answers or no documents, *when* the customer proceeds to payment, *then* the status stays Draft with an explanation. [TC-APP-03]

**AC-09 Document upload** — *Given* an editable application, *when* a PDF/JPG/PNG ≤ 5 MB with matching content is uploaded, *then* it is stored; other types, fake content or larger files are refused. [TC-DOC-01, TC-DOC-02]

**AC-10 Mock payment** — *Given* Payment Pending, *when* the simulated payment fails, *then* status stays Payment Pending and the attempt is recorded; *when* it succeeds, *then* status becomes Submitted with the captured fee. [TC-PAY-01, TC-PAY-03]

**AC-11 Locked after payment** — *Given* a paid application, *when* the customer tries to edit, cancel or pay again, *then* the action is refused. [TC-PAY-02]

**AC-12 Assignment** — *Given* a Submitted application, *when* the owner assigns an active reviewer, *then* status becomes Under Review and only that reviewer can open it and its documents; the owner cannot download documents. [TC-RBAC-05, TC-RBAC-06]

**AC-13 Suggested score** — *Given* configured bands and weights, *when* the reviewer opens an application, *then* each country shows the suggested % computed per BR-15 (hand-computed Germany example = 73 %). [TC-SCORE-01, unit tests]

**AC-14 Override needs reason** — *Given* Under Review, *when* the reviewer changes a suggested score without a reason, *then* nothing is saved; *with* a reason, *then* it is saved and audit-logged. [TC-WF-02]

**AC-15 Ranking** — *Given* final percentages, *when* results are ranked, *then* only countries ≥ threshold are listed, highest first, at most 3, never padded. [unit: rankPathways ×3]

**AC-16 Information request** — *Given* Under Review, *when* the reviewer requests information, *then* the customer sees the note, can edit and upload, and resubmits to Under Review. [TC-WF-03]

**AC-17 Rejection** — *Given* Under Review, *when* the reviewer rejects without a reason, *then* it is refused; with a reason, status becomes Rejected and the customer sees the reason. [TC-WF-04]

**AC-18 Human approval gate** — *Given* an Assessed application, *when* the reviewer releases without ticking the confirmation, or for a stale version, *then* release is refused; with confirmation for the current version, the report is released and logged. Release is impossible before assessment. [TC-WF-02, TC-WF-05, TC-WF-06]

**AC-19 Customer report** — *Given* a released report, *when* the customer opens it, *then* they see the top destinations, reviewer comments, country breakdowns and the disclaimer; before release they get "not found". [TC-WF-02]

**AC-20 Owner dashboard** — *Given* applications in various statuses, *when* the owner opens the dashboard, *then* "Completed" equals released count and "In process" equals Submitted + Under Review + Info Requested + Assessed. [TC-OWN-01]

**AC-21 Score configuration** — *Given* the owner edits a pathway, *when* values are invalid (threshold > 100, bad JSON, "verified" without source/date), *then* nothing is saved and errors are shown; valid changes save, increase the version and are audit-logged. Non-owners cannot change configuration. [TC-CFG-01, TC-CFG-02, TC-PAY-03]

**AC-22 Reviewer management** — *Given* the owner, *when* a reviewer is created, *then* they can log in; *when* deactivated, *then* their session ends and they cannot log in. [TC-OWN-02, TC-AUTH-07]

**AC-23 Security baseline** — Forms without a valid CSRF token are refused; security headers and HttpOnly cookies are present. [TC-SEC-01, TC-SEC-02, TC-DOC-02]

## Traceability summary

| Brief item | FRD requirements | Acceptance criteria |
|---|---|---|
| A-01 Login/Signup | FR-AUTH-01..05 | AC-01..03 |
| A-02 Fixed roles | FR-AUTH-06..07, BR-01 | AC-04, AC-22 |
| A-03 Dashboards | FR-DASH-01..04 | AC-20 |
| A-04 Multiple applications | FR-APP-01 | AC-06 |
| A-05 Customer pages | FR-PROF, FR-APP, FR-DOC | AC-07..09, AC-19 |
| A-06 Reviewer pages and score | FR-REV-01..07 | AC-12..14, AC-16..17 |
| A-07 Score configuration | FR-CFG-01..05 | AC-21 |
| A-08 AI agent (optional) | FR-AI-01 (deferred) | – |
| B-01 Top 3 destinations | FR-REC-02..03, FR-REP-04 | AC-15, AC-19 |
| B-02/B-04 Payment | FR-PAY-01..04 | AC-10..11 |
| B-05 Documents | FR-DOC-01..05 | AC-05, AC-09 |
| B-06 Validation | FR-APP-02..04, FR-REV-03 | AC-07, AC-08, AC-16 |
| B-07 Permitted research | FR-REC-04, BR-21..22 | AC-21 |
| B-08 Scores | FR-REC-01..02 | AC-13 |
| B-09 Assessor review before release | FR-REP-01..03 | AC-18 |
| B-10/B-11 Scope | A6 scope | – |
