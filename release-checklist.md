# Release Checklist – RPAP v1.0

> Per SRS §12.1: quality acceptance (AC-37 to AC-41), plus deployment, secrets and backup checks. Evidence is in `test-results.md`.
>
> ✅ done and verified · 🟡 done with a known gap · ⏳ pending · ❌ not in this release

## 1. Requirements and documents
| Check | Status |
|---|:-:|
| Combined SRS PDF (Part A BRD, Part B FRD, Part C SRS) in `docs/requirements/` | ✅ |
| intent.md (from BRD) | ✅ |
| specs.md (FRD + SRS, with per-requirement implementation status) | ✅ |
| design.md (architecture, data model, lifecycle, access) | ✅ |
| tasks.md (one task per FR, modules M1–M10, owner, status) | ✅ |
| test-results.md (AC-01 to AC-41) | ✅ |
| All Must requirements implemented | 🟡 gaps listed in §7 |
| Team review of every document ("Reviewed" in tasks.md) | ⏳ |

## 2. Quality acceptance (SRS §10.7)
| AC | Check | Status |
|---|---|:-:|
| AC-37 | Load test: 100 users, p95 under 2 s | ⏳ not run |
| AC-38 | HTTPS only, and no secrets in the repository | ✅ |
| AC-39 | 3 test users each complete an application in under 15 min | ⏳ not run |
| AC-40 | Scoring and access-control tests reach ≥ 70% line coverage | ✅ 99.3% |
| AC-41 | Smoke test on Chrome, Edge, Firefox and Safari | ⏳ not run |

## 3. Build and tests
| Check | Status |
|---|:-:|
| `npm install` succeeds | ✅ |
| `npm test`: 56/56 pass (2026-12-15) | ✅ |
| `npm start` creates the database, sample rules and staff accounts | ✅ |

## 4. Secrets and configuration
| Check | Status |
|---|:-:|
| Secrets live only in environment variables; `.env` and `*.local.txt` are git-ignored | ✅ |
| `.env.example` contains placeholders only | ✅ |
| `SEED_OWNER_*`, `SEED_REVIEWER_*`, `SEED_CUSTOMER_*` set on Vercel | ⏳ |
| `COOKIE_SECURE` is on for HTTPS (default on Vercel) | ✅ |

## 5. Deployment
| Check | Status |
|---|:-:|
| Live on Vercel: https://software-engineering-project-gamma.vercel.app (pages load, login form works) | ✅ |
| Owner and Reviewer can log in on the live site | ⏳ after the Vercel variables are set and the site is redeployed |
| Alternative: local `npm start` + `npm run tunnel` (Cloudflare) | ✅ documented |

## 6. Backup and data
| Check | Status |
|---|:-:|
| Local backup: copy `data/app.db` and `uploads/` | ✅ documented |
| Vercel: the database is temporary (`/tmp`) and resets on idle or redeploy; staff accounts and sample rules are re-created | 🟡 demo only |
| Daily backup (NFR-AVL-01) | ❌ |

## 7. Known limitations (gaps against FRD/SRS)
1. **The scoring rules are illustrative samples.** They are labelled "unverified" and link to the official portals. They are not official criteria (D-015).
2. **Payment:** the gateway is a mock, so there is no signed webhook (AC-13) and no receipt download.
3. **Not implemented:**
   - knockout rules (AC-22)
   - "Below threshold" padding (AC-24)
   - the weights-total-100 rule (AC-25)
   - configuration preview
   - account lockout (AC-05)
   - password reset
   - email notifications
   - rejecting a single document (AC-30)
   - a shared reviewer queue (AC-10)
   - customer status counts (AC-08)
4. **Differences from the spec:**
   - sessions last 8 h instead of a 30-min idle timeout
   - the upload limit is 5 MB instead of 10 MB
   - validation happens before payment
   - ties are broken by country name
   - PDF export uses browser print
   - passwords use scrypt instead of bcrypt/Argon2
5. **The optional AI draft module was not built** (AC-34 to AC-36).
6. **The Vercel demo database is temporary.**

## 8. Release approval
| Role | Name | Decision | Date |
|---|---|---|---|
| Project lead | Muhammad Hasan Najeeb | ☐ Approve ☐ Reject | |
| QA / test lead | Muneeb Jilani | ☐ Evidence accepted | |
| Business Owner (client / instructor) | | ☐ Approve | |

The release is approved only when the project lead ticks **Approve** after reviewing the evidence above.
