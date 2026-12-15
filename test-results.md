# Test Results

## 1. Test strategy

| Level | Tool | What it proves |
|---|---|---|
| **Unit** | `node:test` | Scoring maths (bands, weights, percentages, ranking) and the workflow state machine, against **hand-computed** expected values |
| **Integration / functional** | `node:test` + real HTTP (`fetch`) against a fresh app instance with an in-memory database | Every module through its real routes: auth, roles, profile, applications, documents, payment, review, configuration, reports, dashboards |
| **Security** | integration tests | CSRF rejection, security headers, cookie flags, customer isolation, reviewer assignment, role guards, upload validation |
| **Manual exploratory** | browser | Demo flow across all three roles (pending, see §5) |

Principles (AI-DLC): expected results come from the requirements and worked examples, not from the code. Each acceptance criterion in `docs/SRS.md` Part D names the test that verifies it. Only tests that were actually executed are marked as passed.

**How to run:** `npm test`

## 2. Latest run

| | |
|---|---|
| **Date** | 2026-12-15 |
| **Commit** | `9b666d9` + documentation commit |
| **Environment** | Windows 11, Node.js v26.13.1, SQLite 3.54.1 (built-in) |
| **Command** | `npm test` |
| **Result** | **56 tests, 56 passed, 0 failed, 0 skipped** (≈ 7 s) |

## 3. Results by area

### Unit tests: scoring engine (`test/unit/scoring.test.js`)
| Test | Result |
|---|:-:|
| pointsForValue returns the first matching band | ✅ Pass |
| pointsForValue returns 0 when no band matches or value is missing | ✅ Pass |
| pointsForValue respects inclusive min and max bounds | ✅ Pass |
| maxPoints is the highest band | ✅ Pass |
| validateBands accepts good bands and rejects bad ones | ✅ Pass |
| percentage: worked example with weights and full verification (66.7 %) | ✅ Pass |
| percentage: unverified criteria earn 0 when verification is required | ✅ Pass |
| percentage of an empty or zero-max set is 0 | ✅ Pass |
| rankPathways returns top 3 eligible, highest first, ties broken by country name | ✅ Pass |
| rankPathways does not pad the list when fewer than 3 pass the threshold | ✅ Pass |
| rankPathways treats a score equal to the threshold as eligible | ✅ Pass |

### Unit tests: workflow (`test/unit/workflow.test.js`)
| Test | Result |
|---|:-:|
| happy path transitions are allowed for the right role | ✅ Pass |
| info request loop is allowed | ✅ Pass |
| customer cannot skip payment or release reports | ✅ Pass |
| only the reviewer can release; the owner cannot | ✅ Pass |
| a report cannot be released before assessment | ✅ Pass |
| cancellation only before payment | ✅ Pass |
| released, cancelled and rejected are final | ✅ Pass |
| assertTransition throws a clear error for an invalid move | ✅ Pass |
| in-process statuses match the dashboard definition | ✅ Pass |

### Authentication tests (`test/integration/auth.test.js`)
| ID | Test | Result |
|---|---|:-:|
| TC-AUTH-01 | signup creates a customer, hashes the password, logs in, redirects to profile | ✅ Pass |
| TC-AUTH-02 | signup rejects duplicate email (case-insensitive) | ✅ Pass |
| TC-AUTH-03 | signup validates email, password length and confirmation | ✅ Pass |
| TC-AUTH-04 | correct login works; wrong password / unknown email give the same generic error | ✅ Pass |
| TC-AUTH-05 | logout ends the session | ✅ Pass |
| TC-AUTH-06 | public signup cannot create staff roles | ✅ Pass |
| TC-AUTH-07 | deactivated reviewer cannot log in | ✅ Pass |

### Authorization and role-based access tests (`test/integration/access.test.js`)
| ID | Test | Result |
|---|---|:-:|
| TC-RBAC-01 | anonymous users are redirected to login | ✅ Pass |
| TC-RBAC-02 | each role is blocked from other roles' pages | ✅ Pass |
| TC-RBAC-03 | customer A cannot see or change customer B's application | ✅ Pass |
| TC-RBAC-04 | customer A cannot download customer B's document | ✅ Pass |
| TC-RBAC-05 | only the assigned reviewer sees an application and its documents; owner cannot download documents | ✅ Pass |
| TC-RBAC-06 | a reviewer cannot act on an application assigned to someone else | ✅ Pass |

### Security tests
| ID | Test | Result |
|---|---|:-:|
| TC-SEC-01 | POST without a valid CSRF token is rejected (403) | ✅ Pass |
| TC-SEC-02 | security headers set; session cookie HttpOnly + SameSite=Lax | ✅ Pass |
| TC-DOC-02 | upload without a valid CSRF token is rejected | ✅ Pass |

### Application workflow, document, payment, scoring and owner tests (`test/integration/workflow.test.js`)
| ID | Test | Result |
|---|---|:-:|
| TC-PROF-01 | profile validates CNIC and phone, then saves | ✅ Pass |
| TC-APP-01 | a customer can create multiple applications; profile is required first | ✅ Pass |
| TC-APP-02 | answers are validated against field ranges and steps | ✅ Pass |
| TC-APP-03 | cannot proceed to payment with incomplete answers or no documents | ✅ Pass |
| TC-DOC-01 | upload accepts PDF/PNG; rejects other types, fake content and > 5 MB | ✅ Pass |
| TC-PAY-01 | failed mock payment keeps Payment Pending and is recorded; retry succeeds | ✅ Pass |
| TC-PAY-02 | after payment the customer cannot edit, cancel or pay twice | ✅ Pass |
| TC-PAY-03 | fee configurable by owner and captured when moving to payment | ✅ Pass |
| TC-WF-01 | cancel allowed before payment | ✅ Pass |
| TC-WF-02 | end to end: pay → assign → verify → override with reason → complete → release → customer sees report | ✅ Pass |
| TC-WF-03 | info request loop: reviewer asks, customer edits, uploads and resubmits | ✅ Pass |
| TC-WF-04 | reject needs a reason; customer sees it | ✅ Pass |
| TC-WF-05 | report cannot be released while under review | ✅ Pass |
| TC-WF-06 | reopening supersedes the draft; releasing a stale version is refused | ✅ Pass |
| TC-SCORE-01 | suggested score in the app equals hand-computed example (Germany skilled = 73 %) | ✅ Pass |
| TC-CFG-01 | score configuration validates input, versions the pathway and audits the change | ✅ Pass |
| TC-CFG-02 | customers and reviewers cannot change scoring configuration | ✅ Pass |
| TC-OWN-01 | owner dashboard totals for done and in-process match the definition | ✅ Pass |
| TC-OWN-02 | owner creates and deactivates a reviewer (session ends) | ✅ Pass |
| TC-OWN-03 | owner can open application history and audit log; no document links | ✅ Pass |

## 4. Failed test cases and retesting

Failures found during development and fixed before this release:

| # | Test | Failure observed | Root cause | Fix | Retest |
|---|---|---|---|---|:-:|
| F-1 | All unit tests (first run) | Modules not found | TDD: tests written before `scoring.js` / `workflow.js` existed | Implemented modules | ✅ 20/20 pass |
| F-2 | TC-APP-01 | Dashboard did not show "Skilled work" | **Test bug:** `SELECT id FROM categories` without `ORDER BY` returned rows in index order (Business, Family) | Added `ORDER BY id` in the test | ✅ Pass |
| F-3 | TC-WF-02 | Saving reviewer scores returned 400 with errors on the wrong criteria | **Real bug:** form fields named `c[1][final]` … were parsed by the body parser as an **array**, shifting values to the wrong criterion IDs (affects real browsers too) | Field names changed to `c[k<id>]` and decoded in routes (reviewer scores and owner pathway editor) | ✅ Pass |
| F-4 | TC-CFG-01 | "not valid JSON" error missing | Same root cause as F-3 in the owner pathway form | Same fix | ✅ Pass |
| F-5 | TC-OWN-01 | No released applications | Knock-on effect of F-3 (end-to-end test could not release) | Fixed by F-3 | ✅ Pass |

Final run after fixes: **56 / 56 passed**.

## 5. Not yet executed (honest status)

| Item | Status |
|---|---|
| Manual browser walkthrough of the full demo script by QA (M4) | ⏳ Not executed yet. The landing page was smoke-checked in a browser |
| Cross-browser / mobile layout check | ⏳ Not executed |
| Load / performance test (NFR-PERF-01) | ⏳ Not executed |
| Accessibility audit with a screen reader | ⏳ Not executed |
| AI assistant tests | ⏸ Feature deferred |

## 6. Known bugs and limitations
No open functional bugs are known from the automated suite. Known limitations are listed in `release-checklist.md` §11.
