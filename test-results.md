# Test Results – RPAP

> Pass/fail evidence for acceptance criteria **AC-01 to AC-41** (FRD §6, SRS §10).
> Only criteria that were actually executed are marked Pass. Others are marked **Not implemented** or **Not run**.

## Test run
| Item | Value |
|---|---|
| Date | 2026-12-15 |
| Environment | Windows 11, Node.js v26.13.1, in-memory SQLite |
| Command | `npm test` (node:test; real HTTP integration tests) |
| Result | **56 tests, 56 passed, 0 failed** |
| Coverage (`--experimental-test-coverage`) | scoring.js 100% lines · workflow.js 100% · auth.js 96.3% · app.js (access control) 100% · total 99.3% |
| Live check | https://software-engineering-project-gamma.vercel.app – pages load over HTTPS; a login with a wrong password is refused (HTTP 401) |

Legend: **Pass** = executed and met · **Partial** = executed, but the behaviour differs from the AC as noted · **Not impl.** = feature not in this release · **Not run** = not executed yet.

## 10.1 Authentication and roles
| AC | Req | Evidence | Result |
|---|---|---|:-:|
| AC-01 | FR-AUTH-01 | TC-AUTH-01: Customer account is created and logged in. It lands on the profile page (profile is required before the first application), not directly on the dashboard | Partial |
| AC-02 | FR-AUTH-02 | TC-AUTH-02: duplicate email refused (case-insensitive) and no account created. Message: "An account with this email already exists" | Pass |
| AC-03 | FR-AUTH-03, 04 | TC-AUTH-04, TC-RBAC-02: each role lands on its own dashboard and is blocked from the other roles | Pass |
| AC-04 | FR-AUTH-03 | TC-AUTH-04: generic error "Incorrect email or password" | Pass |
| AC-05 | NFR-SEC-04 | Account lockout | Not impl. |
| AC-06 | FR-AUTH-05 | TC-OWN-02 (Owner creates/deactivates reviewer), TC-AUTH-07, TC-AUTH-06 (signup cannot create staff) | Pass |
| AC-07 | NFR-SEC-01 | Database inspected 2026-12-15: every `password_hash` is `scrypt$salt$hash`, 0 plain-text rows. (SRS names bcrypt/Argon2; scrypt is an equivalent salted, memory-hard hash) | Pass |

## 10.2 Dashboards
| AC | Req | Evidence | Result |
|---|---|---|:-:|
| AC-08 | FR-DASH-01, 02 | Per-status counts on the customer dashboard | Not impl. |
| AC-09 | FR-DASH-03 | TC-OWN-01: done and in-process totals match. Awaiting-payment and revenue figures not asserted by a test | Partial |
| AC-10 | FR-DASH-05 | Shared "Scored" queue (cases are assigned by the Owner instead) | Not impl. |

## 10.3 Customer application, payment and documents
| AC | Req | Evidence | Result |
|---|---|---|:-:|
| AC-11 | FR-APP-01 | TC-APP-01 | Pass |
| AC-12 | FR-APP-03 | Draft persists in the database; save–logout–return not tested explicitly | Not run |
| AC-13 | FR-PAY-02, IF-02 | Signed gateway webhook (mock gateway used, TC-PAY-01 success path) | Not impl. |
| AC-14 | FR-PAY-04 | TC-PAY-01: declined payment stays Payment Pending, retry succeeds; TC-RBAC-05: unassigned cases hidden from reviewers | Pass |
| AC-15 | NFR-REL-01 | TC-PAY-02: a second payment is refused, no status change | Partial (no webhook) |
| AC-16 | FR-DOC-02 | TC-DOC-01: wrong type, fake content and an oversize file are rejected; other files stay. Limit is 5 MB (FRD: 10 MB) | Pass |
| AC-17 | FR-APP-05, BR-F-5 | TC-PAY-02: editing blocked after payment. Message wording differs | Pass |
| AC-18 | NFR-SEC-03 | TC-RBAC-03/04: 404 for another customer's application and documents. The attempt is not written to the audit log | Partial |

## 10.4 Validation, scoring and configuration
| AC | Req | Evidence | Result |
|---|---|---|:-:|
| AC-19 | FR-VAL-01, 03 | TC-APP-03: an incomplete application cannot proceed (validation happens before payment, not after) | Partial |
| AC-20 | FR-VAL-03 | TC-WF-03: info request → customer edits → resubmits → back under review | Partial |
| AC-21 | FR-SCORE-02, BR-F-1 | `percentage()` with weights 40/30/30 and points 8/6/5 of 10 → **65.0** (executed 2026-12-15) | Pass |
| AC-22 | FR-SCORE-03 | Knockout rules | Not impl. |
| AC-23 | FR-SCORE-04, BR-F-2 | Unit test "rankPathways returns top 3…": exactly 3, highest first. Ties broken by country name, not language points | Partial |
| AC-24 | BR-F-3 | "Below threshold" padding (the current rule is never to pad; unit test confirms) | Not impl. |
| AC-25 | FR-CONF-03 | Weights-total-100 rule | Not impl. |
| AC-26 | FR-CONF-04, BR-F-6 | TC-CFG-01 (pathway version increments, audited) and TC-WF-06 (report is a frozen snapshot). v1/v2 activation flow not tested | Partial |
| AC-27 | Access matrix | TC-CFG-02: customers and reviewers cannot change the configuration | Pass |

## 10.5 Review, approval and release
| AC | Req | Evidence | Result |
|---|---|---|:-:|
| AC-28 | FR-REV-01 | TC-WF-02: one case view with profile, documents, per-criterion scores and proposed top 3 | Pass |
| AC-29 | FR-REV-02 | TC-WF-02: override without a reason refused; with a reason saved, recalculated and audited | Pass |
| AC-30 | FR-DOC-04, 05 | Per-document reject with reason | Not impl. |
| AC-31 | BR-2, BR-F-4 | TC-WF-05 and workflow unit tests: no report is visible before release | Pass |
| AC-32 | FR-REP-01, 02 | TC-WF-02: status Released and the customer sees the report (top 3, scores, sources, disclaimer). No email; PDF only via browser print | Partial |
| AC-33 | FR-AUD-01 | TC-OWN-03: the Owner opens the audit log | Pass |

## 10.6 AI draft (optional)
| AC | Result |
|---|:-:|
| AC-34, AC-35, AC-36 | Not impl. (optional module deferred, D-015) |

## 10.7 Quality acceptance
| AC | Requirement | Evidence | Result |
|---|---|---|:-:|
| AC-37 | NFR-PERF-01 load test | — | Not run |
| AC-38 | NFR-SEC-02, 06 | Vercel serves HTTPS (checked). Git history scanned for `PASSWORD=`/`SECRET=`/`API_KEY=` values: none apart from placeholders | Pass |
| AC-39 | NFR-USE-01 3 users < 15 min | — | Not run |
| AC-40 | NFR-MNT-01 ≥ 70% coverage | 99.3% line coverage of scoring and access-control modules (measured) | Pass |
| AC-41 | NFR-PORT-01 browsers | — | Not run |

## Manual browser walkthrough (2026-12-16)
Run by Claude Code in the built-in browser against a fresh in-memory server (not the live site), after the colour and landing-card changes:

| Step | Result |
|---|---|
| Customer signs up, completes profile, creates a Skilled work application, saves details | Pass |
| Customer uploads a PDF document; document listed | Pass |
| Mock payment (JazzCash, success) moves application to Submitted | Pass |
| Owner assigns reviewer; status becomes Under Review | Pass |
| Reviewer opens the customer's document (200, application/pdf) | Pass |
| Reviewer verifies criteria, saves scores, completes assessment; draft report shown | Pass |
| Release without ticking confirmation is refused (400 with message) | Pass |
| Release with confirmation; customer sees top 3 destinations | Pass |
| Customer gets 403 on /owner and /reviewer pages and 404 on another application; owner gets 403 on documents | Pass |
| Audit log shows document views, score reviews and release | Pass |
| Landing, log-in and dashboards checked at 375 px, 768 px and 1280 px; no horizontal scroll | Pass |

## Summary
| Result | Count |
|---|:-:|
| Pass | 17 |
| Partial | 9 |
| Not implemented | 11 (incl. 3 optional AI) |
| Not run | 4 |

## Defects found and fixed during development
| ID | Defect | Fix | Retest |
|---|---|---|---|
| F-1 | The body parser turned numeric form keys (`c[12]`) into arrays, so scores were saved on the wrong criteria | Keys are prefixed with `k` (`c[k12]`) | TC-WF-02, TC-CFG-01, TC-OWN-01 pass |
| F-2 | A test listed categories without `ORDER BY` | Added ordering | TC-APP-01 pass |
| F-3 | Server printed "running" when the port was already in use | The listen error is now reported | Not retested yet |
