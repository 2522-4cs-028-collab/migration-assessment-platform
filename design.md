# Design – RPAP

> Derived from SRS v1.0 §3.1 (architecture), §6 (data model), the FRD lifecycle and the access matrix (`docs/requirements/`). SRS §3.1 allows the team to substitute equivalent technologies. The final choices are recorded here.

## 0. SRS reference architecture vs. implemented design
| SRS §3.1 suggests | Implemented | Reason |
|---|---|---|
| SPA client (e.g. React), responsive from 360 px | Server-rendered EJS pages, responsive CSS | No build step; forms work without JavaScript; CSP without inline scripts |
| REST API (Node.js/Express or Django) | Node.js 22+ / Express 5, form endpoints with server-side role and ownership checks | Same layer, simpler for a monolith |
| Relational DB (e.g. PostgreSQL) | SQLite (`node:sqlite`) with constraints, foreign keys and transactions | Zero setup; swappable for PostgreSQL |
| Private file storage | Private `uploads/` folder, served only through an authorised route | Same intent |
| Payment gateway (test mode) | Built-in mock gateway | No provider selected yet (D-007) |
| Email service, LLM API | Not in this release | FR-NOTIF (S) and the AI module (C) deferred |
| Hosting with HTTPS | Vercel (HTTPS), or a local/Cloudflare Tunnel demo | See `docs/deployment.md` |

The status mapping between the FRD's 9 statuses and the implemented statuses is in `specs.md` §2.

## 1. Architecture overview

A layered, server-rendered web application (monolith). This is the simplest architecture that meets the requirements, can be demonstrated on one laptop, and keeps all authorization on the server.

```mermaid
flowchart LR
    B[Browser<br/>HTML forms + CSS] -->|HTTPS/HTTP| R
    subgraph Node.js process
      R[Express routes<br/>auth · customer · reviewer · owner · shared] --> M[Middleware<br/>session · CSRF · role guard · headers]
      R --> S[Services<br/>auth · applications · assessment · catalog]
      S --> D[Domain, pure functions<br/>scoring · workflow · fields]
      S --> DB[(SQLite<br/>data/app.db)]
      S --> F[[Private file store<br/>uploads/]]
      R --> V[EJS views]
    end
```

| Layer | Folder | Responsibility |
|---|---|---|
| Presentation | `src/views`, `src/public` | EJS templates, CSS. No business logic |
| Routes (controllers) | `src/routes` | Parse requests, call services, choose view. Role guard per router |
| Services | `src/services` | Use cases, object-level authorization, transactions, audit logging |
| Domain | `src/domain` | Pure rules: scoring maths, status transitions, field definitions. Unit-tested |
| Persistence | `src/db.js` | Schema, constraints, transactions, audit helper |

## 2. Technology stack (D-014)

| Concern | Choice | Why |
|---|---|---|
| Runtime | Node.js ≥ 22.5 | One language end to end; built-in SQLite, crypto and test runner |
| Web framework | Express 5 | Mature, minimal, well known |
| Views | EJS (server-side rendering) | No build step; forms work without JavaScript; easy to secure |
| Database | SQLite via `node:sqlite` | Zero setup, single file, real SQL with constraints; replaceable by PostgreSQL later |
| Passwords | `crypto.scrypt` (built-in) | Memory-hard hash, no native dependency |
| Uploads | Multer (memory storage → validated → disk) | Size/type limits before writing |
| Tests | `node:test` + `fetch` | No extra dependencies; real HTTP integration tests |

Runtime dependencies: **express, ejs, multer** only.

## 3. Frontend architecture
- One layout (`partials/header`, `partials/footer`) with role-specific navigation.
- Pages per role: `customer/*`, `reviewer/*`, `owner/*`, shared `report.ejs`, `login`, `signup`, `error`.
- Plain HTML forms with POST + redirect (PRG pattern) and flash messages via query string.
- No inline scripts (strict Content-Security-Policy). Expand/collapse uses native `<details>`.
- Responsive CSS grid; visible focus outline; labels on all inputs; errors with `role="alert"`.

## 4. Backend architecture

| Router | Base path | Guard | Main endpoints |
|---|---|---|---|
| auth | `/` | public | `GET/POST /signup`, `GET/POST /login`, `POST /logout` |
| customer | `/customer` | customer | dashboard, profile, applications (create, answers, documents, proceed, payment, back-to-draft, cancel, resubmit, report) |
| reviewer | `/reviewer` | reviewer | queue, application, scores, request-info, reject, complete, reopen, report, release |
| owner | `/owner` | owner | dashboard, application detail, assign, config (fee, pathways), reviewers, audit |
| shared | `/documents/:id` | customer, reviewer | private document download |

### API / route table

| Method | Path | Role | Effect |
|---|---|---|---|
| POST | /signup | public | Create customer + session |
| POST | /login | public | Start session |
| POST | /logout | any | End session |
| GET/POST | /customer/profile | customer | View / save profile |
| POST | /customer/applications | customer | Create application (`category_id`) |
| GET | /customer/applications/:id | customer (owner) | View/edit |
| POST | /customer/applications/:id/answers | customer | Save answers (Draft / Info Requested) |
| POST | /customer/applications/:id/documents | customer | Upload (multipart, CSRF checked after parse) |
| POST | /customer/applications/:id/documents/:docId/delete | customer | Remove document |
| POST | /customer/applications/:id/proceed | customer | Draft → Payment Pending |
| GET/POST | /customer/applications/:id/payment | customer | Mock checkout → Submitted |
| POST | /customer/applications/:id/back-to-draft · /cancel · /resubmit | customer | Status changes |
| GET | /customer/applications/:id/report | customer | Released report only |
| GET | /reviewer/applications/:id | reviewer (assigned) | Review workspace |
| POST | /reviewer/applications/:id/scores | reviewer | Save verification/overrides |
| POST | /reviewer/applications/:id/request-info · /reject · /complete · /reopen · /release | reviewer | Status changes |
| GET | /reviewer/applications/:id/report | reviewer | Draft preview / released report |
| GET | /owner | owner | Dashboard (+ `?status=` filter) |
| POST | /owner/applications/:id/assign | owner | Assign/reassign reviewer |
| GET/POST | /owner/config, /owner/config/fee, /owner/config/pathways/:id | owner | Scoring configuration |
| GET/POST | /owner/reviewers, /owner/reviewers/:id/toggle | owner | Reviewer accounts |
| GET | /owner/audit | owner | Audit log |
| GET | /documents/:id | customer (own) / reviewer (assigned) | File download |

## 5. Database design

```mermaid
erDiagram
    USERS ||--o| CUSTOMER_PROFILES : has
    USERS ||--o{ SESSIONS : has
    USERS ||--o{ APPLICATIONS : "submits (customer)"
    USERS ||--o{ APPLICATIONS : "reviews (reviewer)"
    CATEGORIES ||--o{ APPLICATIONS : "is for"
    COUNTRIES ||--o{ PATHWAYS : offers
    CATEGORIES ||--o{ PATHWAYS : "of type"
    PATHWAYS ||--o{ CRITERIA : "scored by"
    APPLICATIONS ||--o{ DOCUMENTS : has
    APPLICATIONS ||--o{ PAYMENTS : has
    APPLICATIONS ||--o{ CRITERION_SCORES : has
    CRITERIA ||--o{ CRITERION_SCORES : "scored in"
    APPLICATIONS ||--o{ REPORTS : "versions"
    USERS ||--o{ AUDIT_LOG : performs

    USERS {
        int id PK
        text email UK
        text password_hash
        text full_name
        text role "customer|owner|reviewer"
        int active
    }
    SESSIONS {
        text token PK
        int user_id FK
        text csrf
        text expires_at
    }
    CUSTOMER_PROFILES {
        int user_id PK
        text phone
        text cnic
        text date_of_birth
        text city
        text marital_status
        int dependents
    }
    COUNTRIES {
        int id PK
        text code UK
        text name
        int active
    }
    CATEGORIES {
        int id PK
        text code UK
        text name
    }
    PATHWAYS {
        int id PK
        int country_id FK
        int category_id FK
        real threshold_pct
        text source_url
        text verification_status
        text retrieved_at
        int active
        int version
    }
    CRITERIA {
        int id PK
        int pathway_id FK
        text field
        text label
        text bands "JSON"
        real weight
    }
    APPLICATIONS {
        int id PK
        int customer_id FK
        int category_id FK
        text status
        text answers "JSON"
        int fee_pkr
        int reviewer_id FK
        text info_request_note
        text rejection_reason
    }
    DOCUMENTS {
        int id PK
        int application_id FK
        text doc_type
        text original_name
        text stored_name UK
        text mime_type
        int size_bytes
    }
    PAYMENTS {
        int id PK
        int application_id FK
        int amount_pkr
        text method
        text status
        text reference UK
    }
    CRITERION_SCORES {
        int id PK
        int application_id FK
        int criterion_id FK
        real suggested_points
        real final_points
        int verified
        text override_reason
    }
    REPORTS {
        int id PK
        int application_id FK
        int version
        text content "JSON snapshot"
        text status "draft|released|superseded"
        int released_by FK
    }
    AUDIT_LOG {
        int id PK
        int actor_id FK
        text action
        text entity
        int entity_id
        text details "JSON"
    }
    SETTINGS {
        text key PK
        text value
    }
```

Design notes:
- **Constraints** enforce roles, statuses, ranges and uniqueness at the database level (`CHECK`, `UNIQUE (country_id, category_id)`, `UNIQUE (application_id, version)`, foreign keys ON).
- **Answers** are a JSON object because each category asks different fields; they are validated in `domain/fields.js` before storage.
- **Reports** store a JSON snapshot so a released report never changes even if rules change later.
- **Pathway version** increments on every configuration save; the version is stored in each report.

## 6. Authentication and authorization design

```mermaid
sequenceDiagram
    participant U as Browser
    participant A as Express
    participant DB as SQLite
    U->>A: POST /login (email, password, _csrf)
    A->>A: check double-submit CSRF (pre_csrf cookie)
    A->>DB: SELECT user by email
    A->>A: scrypt verify (timing-safe)
    A->>DB: INSERT session (token, csrf, expires)
    A-->>U: 302 + Set-Cookie sid (HttpOnly, SameSite=Lax)
    U->>A: GET /customer/applications/7 (cookie)
    A->>DB: load session + user
    A->>A: role guard (customer)
    A->>DB: load application 7
    A->>A: owner check (customer_id == user.id) else 404
    A-->>U: 200 page with per-session CSRF token
```

- **Three layers of checks:** (1) router-level role guard, (2) service-level object check (`getApplicationFor`, `getDocumentFor`, `requireAssignedReviewer`), (3) workflow transition check (`assertTransition`).
- Forbidden objects return **404** so their existence is not revealed.

## 7. Key workflow: assessment to release

```mermaid
sequenceDiagram
    actor C as Customer
    actor O as Owner
    actor R as Reviewer
    participant S as System
    C->>S: answers + documents, proceed, pay (mock)
    S-->>C: status Submitted
    O->>S: assign reviewer
    S-->>R: appears in queue (Under Review)
    R->>S: open application
    S->>S: ensureScores(): suggested points per criterion × 7 countries
    R->>S: verify criteria / override with reason
    S->>S: audit score.override
    R->>S: complete (comments)
    S->>S: buildResults → rank → draft report vN (snapshot)
    R->>S: preview, tick confirm, release vN
    S->>S: check status Assessed, current version, assigned reviewer
    S-->>C: report released (top 3 + breakdown)
```

## 8. Use case diagram

```mermaid
flowchart LR
    Customer((Customer))
    Reviewer((Reviewer))
    Owner((Business Owner))
    subgraph System
      UC1[Sign up / Log in]
      UC2[Manage profile]
      UC3[Submit application + documents]
      UC4[Pay fee - mock]
      UC5[View status and report]
      UC6[Review, verify and score]
      UC7[Request information / reject]
      UC8[Approve and release report]
      UC9[Assign reviewers]
      UC10[Configure scoring and fee]
      UC11[Manage reviewers]
      UC12[View dashboard and audit log]
    end
    Customer --- UC1 & UC2 & UC3 & UC4 & UC5
    Reviewer --- UC1 & UC6 & UC7 & UC8
    Owner --- UC1 & UC9 & UC10 & UC11 & UC12
```

## 9. UI/UX decisions
- **One clear next action per status** (e.g. "Proceed to payment", "Send back to reviewer", "Review draft report and release").
- **Status badges** with consistent colours on all dashboards.
- **Explainability first:** reports open the top-3 countries' breakdowns by default and show weights, verification and override reasons.
- **Honesty labels:** "sample rules – not official", "Demo payment", disclaimers on every report and footer.
- **Reviewer scoring table** shows suggested vs final per criterion with reason fields next to them, so overrides are deliberate.
- **Owner never sees documents**, only counts, which keeps the UI simple and data private.

## 10. Security architecture

| Threat | Control |
|---|---|
| Password theft from DB | scrypt + per-user salt; plain passwords never stored or logged |
| Session hijacking | 256-bit random tokens, HttpOnly, SameSite=Lax, Secure flag via env, 8 h expiry, server-side revocation |
| CSRF | Per-session token on every POST; double-submit cookie for login/signup; multipart checked after parsing |
| IDOR (accessing others' data) | Ownership/assignment check in every service call; 404 on mismatch; tests TC-RBAC-03..06 |
| Privilege escalation | Role from DB only; signup hard-codes `customer`; role guard per router |
| XSS | EJS escaping; CSP `script-src 'self'` and no inline scripts |
| Clickjacking | `X-Frame-Options: DENY`, `frame-ancestors 'none'` |
| Malicious uploads | Type allow-list + magic-number check + size limit; random names; served with stored MIME type and `nosniff`; never executed |
| SQL injection | Prepared statements only |
| Repudiation | Audit log for logins, payments, scores, overrides, config, releases, document views |
| Secrets in repo | `.env` git-ignored; `.env.example` placeholders only |

Known gaps (see `release-checklist.md`): no login rate limiting, no HTTPS termination in the app itself (use a reverse proxy), no malware scanning of uploads.

## 11. AI usage (process, not product)
Following AWS AI-DLC: the AI assistant drafted the interview questions, decision log, code, tests and documents; the Product Owner validated every decision recorded in `docs/decision-log.md`. The delivered product contains **no runtime AI**; the optional AI agent (A-08) is deferred.
