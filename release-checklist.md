# Release Checklist – v1.0 (university submission)

Legend: ✅ done and verified · ⏳ pending (someone must do it) · ⚠ done with a known limitation · ⏸ deferred

## 1. Requirements verification
| Check | Status | Evidence |
|---|:-:|---|
| A-01 Login/Signup (email + password) | ✅ | TC-AUTH-01…07 |
| A-02 Fixed roles: Customer, Business Owner, Reviewer | ✅ | TC-RBAC-01…02, TC-AUTH-06 |
| A-03 Dashboard per role (owner totals done / in process; customer own applications) | ✅ | TC-OWN-01, dashboards |
| A-04 Customer can submit multiple applications | ✅ | TC-APP-01 |
| A-05 Customer pages to submit and view information | ✅ | TC-PROF-01, TC-APP-02/03, TC-WF-02 |
| A-06 Reviewer pages: view data, assess, score | ✅ | TC-WF-02…06, TC-SCORE-01 |
| A-07 Score configuration by Business Owner | ✅ | TC-CFG-01/02, TC-PAY-03 |
| A-08 Optional AI agent | ⏸ | Deferred (D-015) |
| B-01 Recommend 3 best places | ✅ | rankPathways unit tests, TC-WF-02 |
| B-02/B-04 Pay and confirm payment | ⚠ | Mock payment only (TC-PAY-01/02) |
| B-05 Manage documents | ✅ | TC-DOC-01/02, TC-RBAC-04/05 |
| B-06 Validate information | ✅ | TC-APP-02/03, TC-WF-03 |
| B-07 Consult permitted research | ⚠ | Source links and verification status per pathway. Rules are labelled samples, not researched criteria (D-015) |
| B-08 Calculate scores, prepare pathway options | ✅ | TC-SCORE-01, unit tests |
| B-09 Authorized assessor reviews before release | ✅ | TC-WF-02, TC-WF-05, TC-WF-06 |
| B-10/B-11 Selected pathways; filing excluded | ✅ | Scope in SRS §A6 |

## 2. Documentation verification
| Check | Status |
|---|:-:|
| `docs/SRS.md` with BRD, FRD, NFR, acceptance criteria, traceability | ✅ |
| `intent.md` | ✅ |
| `specs.md` | ✅ |
| `design.md` (architecture, ERD, sequence/state/use-case diagrams, security) | ✅ |
| `tasks.md` | ✅ |
| `test-results.md` (real run output only) | ✅ |
| `release-checklist.md` (this file) | ✅ |
| `README.md` (setup, run, test, demo script) | ✅ |
| `docs/decision-log.md`, `docs/assignment-requirements.md`, `docs/aidlc-alignment.md` | ✅ |
| Team reviewed all documents (Mob Elaboration) | ⏳ |

## 3. Code review
| Check | Status |
|---|:-:|
| AI-generated code read by the author before commit | ✅ |
| Independent peer review of each module by a second team member (T-84) | ⏳ |
| No unrequested features or dependencies (3 runtime deps: express, ejs, multer) | ✅ |

## 4. Build verification
| Check | Status |
|---|:-:|
| `npm install` completes with 0 vulnerabilities reported | ✅ |
| `npm start` / `npm run seed` create catalogue and staff accounts | ✅ |
| `npm start` serves the app on port 3000 | ✅ |

## 5. Test verification
| Check | Status |
|---|:-:|
| `npm test`: 56/56 passing on 2026-12-15 | ✅ |
| Manual browser walkthrough of all three roles (T-83) | ⏳ |

## 6. Database setup
| Check | Status |
|---|:-:|
| Schema created automatically on start (`src/db.js`) with constraints and foreign keys | ✅ |
| Catalogue seeded once (7 countries × 4 categories, 28 pathways) | ✅ |
| Database file `data/app.db` and `uploads/` are git-ignored | ✅ |
| Backup = copy `data/app.db` + `uploads/`; restore = put them back | ✅ documented |

## 7. Environment variables
| Variable | Purpose | Status |
|---|---|:-:|
| `PORT` | HTTP port (default 3000) | ✅ |
| `SEED_OWNER_EMAIL`, `SEED_OWNER_PASSWORD` | Owner account created by `npm run seed` | ✅ |
| `SEED_REVIEWER_EMAIL`, `SEED_REVIEWER_PASSWORD` | Optional demo reviewer | ✅ |
| `SEED_CUSTOMER_EMAIL`, `SEED_CUSTOMER_PASSWORD` | Optional ready-made demo customer | ✅ |
| `COOKIE_SECURE` | `1` when served over HTTPS | ✅ |
| `DB_PATH`, `UPLOAD_DIR` | Optional custom locations | ✅ |
| `.env` is git-ignored; only `.env.example` with placeholders is committed | ✅ |

## 8. Security checks
| Check | Status |
|---|:-:|
| Passwords hashed (scrypt), never logged | ✅ |
| CSRF protection on all forms (incl. login, signup, upload) | ✅ TC-SEC-01, TC-DOC-02 |
| Server-side role and ownership checks; customer isolation tested | ✅ TC-RBAC-* |
| Security headers (CSP, frame, nosniff, referrer) | ✅ TC-SEC-02 |
| Upload type/content/size validation; private storage | ✅ TC-DOC-01 |
| No secrets in git history | ✅ |
| Audit log for sensitive actions | ✅ |
| Login rate limiting / account lockout | ⚠ Not implemented |
| HTTPS | ⚠ Use a reverse proxy (e.g. Caddy/Nginx) when deployed; local demo is HTTP |
| Malware scanning of uploads | ⚠ Not implemented |

## 9. Deployment readiness
| Check | Status |
|---|:-:|
| Runs locally on Node.js ≥ 22.5 with no external services | ✅ |
| Live on Vercel: https://software-engineering-project-gamma.vercel.app (checked 2026-12-15: pages load, login form works; database temporary) | ✅ |
| Repo pushed to GitHub | ⏳ |

## 10. Demo readiness
| Check | Status |
|---|:-:|
| Demo script in README (customer → owner → reviewer → customer) | ✅ |
| Owner and reviewer demo accounts seeded from `.env` | ✅ |
| Demo uses synthetic data and sample PDFs only | ⏳ prepare 2–3 dummy PDFs |
| Rehearsal done | ⏳ |

## 11. Known limitations
1. **Scoring rules are illustrative samples**, not official immigration criteria. Every pathway is labelled "unverified" and links to the official portal. The Business Owner must verify and edit them before real use (D-015).
2. **Payment is simulated.** No real gateway, no refunds.
3. **Optional AI assistant not built** (A-08).
4. No email/SMS notifications; no password reset; no login rate limiting.
5. Owner cannot add new countries, categories or criteria from the UI (only edit existing ones).
6. Report export is via the browser's print to PDF; there is no dedicated PDF generator.
7. Single-process SQLite deployment; suitable for a demo or small consultancy.

## 12. Final release approval
| Role | Name | Decision | Date |
|---|---|---|---|
| Product Owner (M1) | Muhammad Hasan Najeeb | ☐ Approve ☐ Reject | |
| QA lead (M4) | Muneeb Jilani | ☐ Evidence accepted | |

Release is approved only when the Product Owner ticks **Approve** after reviewing the evidence above.
