# Assignment Requirements Checklist

The assignment brief is the authoritative source for **what** we build. Each item gets an ID so the SRS, specs, tasks and tests can trace back to it. Wording is condensed from the brief.

## Minimum modules

| ID | Requirement | Mandatory |
|---|---|---|
| A-01 | Login and signup with email and password | Yes |
| A-02 | Fixed roles: Customer, Business Owner, Reviewer/Assessment Person | Yes |
| A-03 | A dashboard per role with relevant information (e.g. Business Owner sees totals of assessments done and in process; Customer sees own applications) | Yes |
| A-04 | A customer can submit multiple applications | Yes |
| A-05 | Customer pages to submit and view information | Yes |
| A-06 | Reviewer pages to view customer data, perform an assessment and give a score | Yes |
| A-07 | Score configuration page used by the Business Owner | Yes |
| A-08 | AI agent that reviews customer data and drafts an assessment report for the reviewer, on request | Optional |

## Business service

| ID | Requirement |
|---|---|
| B-01 | Give interested customers a migration assessment and recommend the **3 best places** to relocate |
| B-02 | Customers **pay** for an assessment of possible relocation pathways |
| B-03 | Customers submit profile information and supporting evidence |
| B-04 | The application confirms payment |
| B-05 | The application manages documents |
| B-06 | The application validates information |
| B-07 | The application consults permitted research |
| B-08 | The application calculates scores and prepares pathway options |
| B-09 | An **authorized assessor reviews the result before the report is released** |
| B-10 | Initial scope covers **selected pathways** only |
| B-11 | Application filing (visa submission) is **out of scope** |

## Deliverables

| ID | Deliverable |
|---|---|
| S-01 | SRS document that clearly shows the BRD, the FRD and acceptance criteria |
| S-02 | Git repository on GitHub or Bitbucket |
| S-03 | `intent.md` |
| S-04 | `specs.md` |
| S-05 | `design.md` |
| S-06 | `tasks.md` |
| S-07 | `test-results.md` |
| S-08 | `release-checklist.md` |

Team size: 4–5 members.

## How agreed decisions cover the brief so far

| Brief item | Decision |
|---|---|
| A-03, B-06 | D-012 (status workflow, dashboard counts, info requests) |
| A-04, B-01 | D-011 (one category per application, top 3 with threshold) |
| B-01, B-10 | D-002 (7 countries), D-003 (4 categories), D-005 (selected pathways fully researched; for v1.0 replaced by D-015 labelled sample rules) |
| B-07 | D-004 (official sources with links and dates); v1.0 links official portals per pathway, rules unverified (D-015) |
| B-02, B-04 | D-007 (fixed fee per application, mocked payment) |
| A-06, A-07, B-08 | D-010 (hybrid scoring: configured rules, system suggestion, reviewer verification/override) |
| S-02 | D-001 (GitHub repository) |
| B-09 | D-009 (Reviewer approves and releases, audit-logged) |
| A-08 | D-015 (optional AI agent deferred) |
| A-01…A-07, S-01…S-08 | Implemented in release 1.0; see `docs/requirements/` (SRS §11 traceability), `specs.md` and `release-checklist.md` |
