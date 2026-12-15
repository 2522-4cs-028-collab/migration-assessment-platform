# Intent – Relocation Pathway Assessment Platform (RPAP)

> Derived from the **BRD v1.0** (`docs/requirements/RPAP_SRS_Complete_BRD_FRD_SRS.pdf`, Part A). Parts B (FRD) and C (SRS) of the same PDF refine it. This repository (`migration-assessment-platform`) is the RPAP implementation.

## 1. Product
RPAP is a web application where customers pay for an assessment of possible relocation pathways. They submit profile information and supporting evidence. The system then:
- confirms payment and manages documents;
- validates information and consults permitted research;
- calculates scores and prepares pathway options.

An authorised assessor (Reviewer) reviews the result before the report is released. The report recommends the **3 best destinations**. Filing any visa or immigration application is out of scope.

## 2. Business problem
People considering relocation find it hard to judge which countries and pathways suit their profile. Advisory firms handle this manually: documents arrive by email, scores live in spreadsheets, and reports are written by hand. The results are:
- inconsistent scores between advisors;
- lost or unverified documents;
- no progress visibility for customers;
- no management view of workload or revenue.

The business needs a paid, auditable and repeatable way to deliver assessments.

## 3. Business objectives
| ID | Objective | Measure of success |
|---|---|---|
| BO-1 | Offer a self-service, paid relocation assessment online | A customer completes signup, payment and submission without staff help |
| BO-2 | Make scoring consistent and transparent | All assessments use the active score configuration; same inputs give the same score |
| BO-3 | Keep a qualified human in control of every released report | 100% of released reports carry an assessor approval record |
| BO-4 | Reduce assessor effort per case | Reviewer sees validated data, scores (and optional AI draft) on one screen |
| BO-5 | Give the business real-time visibility of operations | Owner dashboard shows completed, in-process and revenue |
| BO-6 | Recommend the 3 best destinations per customer | Every released report lists 3 ranked destinations with scores and rationale |

## 4. Users (fixed roles; one role per account)
| Role | Interest | Key needs |
|---|---|---|
| Customer | Where can I realistically relocate? | Easy signup, secure payment and upload, status tracking, clear report |
| Business Owner | Runs the service, sets scoring policy | Score configuration, operations dashboard, reviewer oversight |
| Reviewer / Assessor | Evaluates cases | Case queue, full customer data, scoring tools, approve/return actions |
| Payment provider (external) | Processes the fee | Payment confirmation |
| Course instructor (client) | Evaluates the deliverable | Traceable requirements, working demo, test evidence |

## 5. Scope
**In scope (initial release):**
- Email and password signup and login with the 3 fixed roles.
- Role-specific dashboards.
- Multiple applications per customer, with profile, documents and payment.
- Payment confirmation, document management and data validation.
- Permitted research sources configured by the Business Owner.
- Automatic scoring with the active configuration, and preparation of pathway options.
- Reviewer assessment, score adjustment with justification, approval and release.
- A score configuration page.
- Top 3 destinations in the report.
- *Optional:* an AI draft report on reviewer request.

**Out of scope:**
- Filing applications.
- Legal advice or visa guarantees.
- Pathways outside the selected set.
- Native mobile apps.
- Multi-language support and social login.

## 6. Business rules
- **BR-1:** No assessment work starts until payment is confirmed.
- **BR-2:** No report reaches a customer until an authorised reviewer approves it.
- **BR-3:** Only permitted research sources may inform scoring or the report.
- **BR-4:** An AI draft is advisory. It never changes scores or releases a report.
- **BR-5:** Changing the score configuration does not alter released assessments.

## 7. Assumptions and constraints
- A sandbox/mock payment is used, so no real money is processed.
- Reviewers are created by the Business Owner, and customers self-register.
- The team has 4 members and one semester.
- Personal data follows data-protection principles.

## 8. Implementation decisions for this release
These are recorded in `docs/decision-log.md`:
- **Destinations:** Canada, Australia, UK, Germany, New Zealand, USA, Italy (D-002). Customers are in Pakistan and pay in PKR (D-006).
- **Scoring rules:** the shipped rules are **illustrative samples**, labelled "unverified", and each pathway links to the official portal. They are not official immigration criteria (D-015).
- **Optional AI module:** not built in this release (D-015).
- **Stack:** Node.js + Express + EJS + SQLite, as allowed by SRS §3.1 "the team may substitute equivalent technologies" (D-014).

## 9. Team
| Member | Name | Primary area (SRS §12.2, 4-member variant) |
|---|---|---|
| M1 | Muhammad Hasan Najeeb | Project lead, BRD/FRD/SRS, release checklist, acceptance testing |
| M2 | Muhammad Umer | Backend: authentication, RBAC, dashboards, reviewer workflow, reports (M1, M2, M8, M10) |
| M3 | Rehan Ahmed | Customer application, documents, payment, UI (M3–M5) and deployment |
| M4 | Muneeb Jilani | Validation, scoring engine, score configuration (M6, M7, M9) and test evidence |
