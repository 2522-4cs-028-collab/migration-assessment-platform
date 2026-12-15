# Tasks

**Team:** 4 members (decision D-013); roles follow the course's AI-DLC roles:

| Member | Name | Roles |
|---|---|---|
| M1 | Muhammad Hasan Najeeb | Product Owner / Client + Business Analyst |
| M2 | Muhammad Umer | Architect / Developer (backend, database, security) |
| M3 | Rehan Ahmed | Developer (frontend, integration) + Operations / Coordinator |
| M4 | Muneeb Jilani | QA / Evaluation lead + Domain assessor / Source owner |

**Status legend:** ✅ Done (implemented and automatically tested) · 👀 Needs human review (AI-drafted; the owner must review and accept) · ⏳ To do · ⏸ Deferred.

**About "Owner":** this column says who is **accountable** for reviewing and accepting the task under AI-DLC. Implementation was AI-assisted (see commit co-author lines). It does **not** claim that member wrote the code. Members tick the "Reviewed" column themselves after checking.

**Estimates** are person-hours for a student team doing the work with AI assistance, including review and testing.

## Phase 1 – Inception (requirements, design, planning)

| ID | Epic / task | Depends on | Pri | Est. (h) | Owner | Status | Reviewed |
|---|---|---|:-:|:-:|:-:|:-:|:-:|
| T-01 | Repository setup, skills install, GitHub Issues labels | – | M | 1 | M3 | ✅ | ☐ |
| T-02 | Requirements interview and decision log (D-001…D-015) | T-01 | M | 3 | M1 | ✅ | ☐ |
| T-03 | Assignment requirement checklist with IDs | T-02 | M | 1 | M1 | ✅ | ☐ |
| T-04 | SRS: BRD, FRD, NFR, use cases, user stories, acceptance criteria | T-02 | M | 4 | M1 | 👀 | ☐ |
| T-05 | intent.md, specs.md | T-04 | M | 2 | M1 | 👀 | ☐ |
| T-06 | Architecture, ERD, sequence/state/use-case diagrams (design.md) | T-04 | M | 3 | M2 | 👀 | ☐ |
| T-07 | Task breakdown and role allocation (this file) | T-04 | M | 1 | M3 | 👀 | ☐ |
| T-08 | AI-DLC process alignment notes | T-02 | S | 1 | M1 | ✅ | ☐ |

## Phase 2 – Construction

### Epic E1 – Foundation and security
| ID | Task | Depends on | Pri | Est. | Owner | Status | Reviewed |
|---|---|---|:-:|:-:|:-:|:-:|:-:|
| T-10 | Project scaffold (Express 5, EJS, env loader, scripts) | T-06 | M | 1 | M2 | ✅ | ☐ |
| T-11 | Database schema with constraints, transactions, audit helper | T-06 | M | 3 | M2 | ✅ | ☐ |
| T-12 | Security middleware: sessions, CSRF, headers, error handling | T-10 | M | 3 | M2 | ✅ | ☐ |
| T-13 | Seed catalogue: 7 countries × 4 categories, sample rules (labelled) | T-11 | M | 2 | M4 | ✅ | ☐ |
| T-14 | Seed script for owner/reviewer accounts from `.env` | T-11 | M | 1 | M3 | ✅ | ☐ |

### Epic E2 – Authentication and roles (A-01, A-02)
| ID | Task | Depends on | Pri | Est. | Owner | Status | Reviewed |
|---|---|---|:-:|:-:|:-:|:-:|:-:|
| T-20 | Signup/login/logout with scrypt hashing | T-12 | M | 3 | M2 | ✅ | ☐ |
| T-21 | Role guards and object-level authorization | T-20 | M | 3 | M2 | ✅ | ☐ |
| T-22 | Login/signup pages | T-20 | M | 2 | M3 | ✅ | ☐ |

### Epic E3 – Customer module (A-03…A-05, B-02…B-06)
| ID | Task | Depends on | Pri | Est. | Owner | Status | Reviewed |
|---|---|---|:-:|:-:|:-:|:-:|:-:|
| T-30 | Profile page with CNIC/phone validation | T-21 | M | 2 | M3 | ✅ | ☐ |
| T-31 | Category field definitions and validation (domain/fields) | T-11 | M | 2 | M2 | ✅ | ☐ |
| T-32 | Applications: create, answers, multiple per customer | T-30, T-31 | M | 3 | M2 | ✅ | ☐ |
| T-33 | Document upload/remove/download with private storage | T-32 | M | 4 | M2 | ✅ | ☐ |
| T-34 | Mock payment (success/failure, references, fee capture) | T-32 | M | 3 | M2 | ✅ | ☐ |
| T-35 | Customer dashboard, application, payment pages | T-32 | M | 4 | M3 | ✅ | ☐ |

### Epic E4 – Assessment, scoring and recommendation (A-06, A-07, B-01, B-08)
| ID | Task | Depends on | Pri | Est. | Owner | Status | Reviewed |
|---|---|---|:-:|:-:|:-:|:-:|:-:|
| T-40 | Scoring engine (bands, weights, %, ranking) – TDD | T-11 | M | 3 | M2 | ✅ | ☐ |
| T-41 | Workflow state machine – TDD | T-11 | M | 2 | M2 | ✅ | ☐ |
| T-42 | Reviewer assignment by owner | T-41 | M | 2 | M2 | ✅ | ☐ |
| T-43 | Reviewer workspace: verify, override with reason, request info, reject | T-40, T-42 | M | 5 | M3 | ✅ | ☐ |
| T-44 | Score configuration pages (fee, thresholds, weights, bands, sources, versions) | T-40 | M | 4 | M3 | ✅ | ☐ |
| T-45 | Verify sample rules against official sources and mark pathways verified | T-44 | S | 8+ | M4 | ⏳ | ☐ |

### Epic E5 – Reports and approval (B-09)
| ID | Task | Depends on | Pri | Est. | Owner | Status | Reviewed |
|---|---|---|:-:|:-:|:-:|:-:|:-:|
| T-50 | Versioned draft reports (snapshot), reopen/supersede | T-43 | M | 3 | M2 | ✅ | ☐ |
| T-51 | Release gate: assigned reviewer, confirmation, version check | T-50 | M | 2 | M2 | ✅ | ☐ |
| T-52 | Report page with top 3, breakdown, sources, disclaimer | T-50 | M | 3 | M3 | ✅ | ☐ |

### Epic E6 – Business owner (A-03, A-07)
| ID | Task | Depends on | Pri | Est. | Owner | Status | Reviewed |
|---|---|---|:-:|:-:|:-:|:-:|:-:|
| T-60 | Owner dashboard stats, filter, per-category bars | T-41 | M | 3 | M3 | ✅ | ☐ |
| T-61 | Reviewer account management | T-20 | M | 2 | M3 | ✅ | ☐ |
| T-62 | Audit log and application history pages | T-11 | M | 2 | M3 | ✅ | ☐ |

### Epic E7 – Optional AI assistant (A-08)
| ID | Task | Depends on | Pri | Est. | Owner | Status | Reviewed |
|---|---|---|:-:|:-:|:-:|:-:|:-:|
| T-70 | AI draft assessment for reviewer (labelled, never auto-released) | T-43 | C | 10 | M4 | ⏸ (D-015) | – |

## Phase 3 – Verification

| ID | Task | Depends on | Pri | Est. | Owner | Status | Reviewed |
|---|---|---|:-:|:-:|:-:|:-:|:-:|
| T-80 | Unit tests: scoring and workflow (20) | T-40, T-41 | M | 2 | M4 | ✅ | ☐ |
| T-81 | Integration tests: auth, RBAC, documents, payment, workflow, config (36) | E2–E6 | M | 5 | M4 | ✅ | ☐ |
| T-82 | test-results.md with real run output | T-81 | M | 1 | M4 | ✅ | ☐ |
| T-83 | Manual exploratory test of the demo script in a browser (all three roles) | T-81 | M | 2 | M4 | ⏳ | ☐ |
| T-84 | Peer code review of every module by a second member | E1–E6 | M | 4 | M1–M4 | ⏳ | ☐ |

## Phase 4 – Operations

| ID | Task | Depends on | Pri | Est. | Owner | Status | Reviewed |
|---|---|---|:-:|:-:|:-:|:-:|:-:|
| T-90 | README with setup, seed, run, test, demo script | T-14 | M | 1 | M3 | ✅ | ☐ |
| T-91 | release-checklist.md | T-82 | M | 1 | M3 | ✅ | ☐ |
| T-92 | Push to GitHub, final release approval by Product Owner | T-91 | M | 0.5 | M1 | ⏳ | ☐ |
| T-93 | Demo rehearsal and university submission | T-92 | M | 2 | All | ⏳ | ☐ |

## Remaining to-do before submission
1. T-83 manual browser run-through and T-84 peer review; tick "Reviewed" boxes honestly.
2. T-92 push and Product Owner sign-off in `release-checklist.md`.
