# Tasks – RPAP

> Per SRS §12.1: one task per functional requirement, grouped by module M1–M10, with owner and status. Requirement text is in `specs.md` and the FRD.
>
> Status: ✅ Done · 🟡 Partly done · ❌ Not done in this release · ⏳ Pending.
> **Reviewed** is ticked by the owner after they personally check the work. Code was generated with an AI assistant (AI-DLC: AI proposes, people validate).

## Team
| Member | Name | Area |
|---|---|---|
| M1 | Muhammad Hasan Najeeb | Project lead, BRD/FRD/SRS, release checklist, acceptance testing |
| M2 | Muhammad Umer | M1 Auth, M2 Dashboards, M8 Reviewer, M10 Reports/Audit |
| M3 | Rehan Ahmed | M3 Applications, M4 Payment, M5 Documents, UI, deployment |
| M4 | Muneeb Jilani | M6 Validation, M7 Scoring, M9 Configuration, test evidence |

## Inception (documents)
| Task | Description | Owner | Status | Reviewed |
|---|---|---|:-:|:-:|
| T-01 | BRD, FRD, SRS v1.0 (`docs/requirements/`) | M1 | ✅ | ☐ |
| T-02 | intent.md, specs.md, design.md, tasks.md | M1 | ✅ | ☐ |
| T-03 | Decision log (`docs/decision-log.md`) | M1 | ✅ | ☐ |

## Construction (one task per requirement)
| Task | Req | Owner | Status | Reviewed |
|---|---|---|:-:|:-:|
| **M1 Authentication** | | | | |
| T-AUTH-01 | FR-AUTH-01 Customer signup | M2 | ✅ | ☐ |
| T-AUTH-02 | FR-AUTH-02 Duplicate email rejected | M2 | ✅ | ☐ |
| T-AUTH-03 | FR-AUTH-03 Login and role routing | M2 | ✅ | ☐ |
| T-AUTH-04 | FR-AUTH-04 Three fixed roles | M2 | ✅ | ☐ |
| T-AUTH-05 | FR-AUTH-05 Owner manages reviewers | M2 | ✅ | ☐ |
| T-AUTH-06 | FR-AUTH-06 Logout and 30-min idle timeout | M2 | 🟡 | ☐ |
| T-AUTH-07 | FR-AUTH-07 Password reset by email | M2 | ❌ | ☐ |
| T-AUTH-08 | NFR-SEC-04 Lockout after 5 failed logins | M2 | ❌ | ☐ |
| **M2 Dashboards** | | | | |
| T-DASH-01 | FR-DASH-01 Customer application list | M2 | 🟡 | ☐ |
| T-DASH-02 | FR-DASH-02 Customer status counts | M2 | 🟡 | ☐ |
| T-DASH-03 | FR-DASH-03 Owner totals and revenue | M2 | ✅ | ☐ |
| T-DASH-04 | FR-DASH-04 Workload and turnaround | M2 | ❌ | ☐ |
| T-DASH-05 | FR-DASH-05 Reviewer queue | M2 | 🟡 | ☐ |
| **M3 Applications** | | | | |
| T-APP-01 | FR-APP-01 Multiple applications | M3 | ✅ | ☐ |
| T-APP-02 | FR-APP-02 Application form fields | M3 | 🟡 | ☐ |
| T-APP-03 | FR-APP-03 Save draft | M3 | ✅ | ☐ |
| T-APP-04 | FR-APP-04 Details, history, messages | M3 | ✅ | ☐ |
| T-APP-05 | FR-APP-05 Edit lock | M3 | ✅ | ☐ |
| T-APP-06 | FR-APP-06 Withdraw | M3 | 🟡 | ☐ |
| **M4 Payment** | | | | |
| T-PAY-01 | FR-PAY-01 Gateway (mock) | M3 | 🟡 | ☐ |
| T-PAY-02 | FR-PAY-02 Confirmed success → Submitted | M3 | 🟡 | ☐ |
| T-PAY-03 | FR-PAY-03 Payment record | M3 | ✅ | ☐ |
| T-PAY-04 | FR-PAY-04 Failure and retry | M3 | ✅ | ☐ |
| T-PAY-05 | FR-PAY-05 Receipt download | M3 | ❌ | ☐ |
| **M5 Documents** | | | | |
| T-DOC-01 | FR-DOC-01 Upload evidence types | M3 | ✅ | ☐ |
| T-DOC-02 | FR-DOC-02 Type, size, count limits | M3 | 🟡 | ☐ |
| T-DOC-03 | FR-DOC-03 Per-document verification status | M3 | 🟡 | ☐ |
| T-DOC-04 | FR-DOC-04 Reviewer verify/reject document | M2 | 🟡 | ☐ |
| T-DOC-05 | FR-DOC-05 Replace rejected document | M3 | 🟡 | ☐ |
| **M6 Validation** | | | | |
| T-VAL-01 | FR-VAL-01 Mandatory fields and documents | M4 | ✅ | ☐ |
| T-VAL-02 | FR-VAL-02 Field rules | M4 | ✅ | ☐ |
| T-VAL-03 | FR-VAL-03 Failed checks → Information Requested | M4 | 🟡 | ☐ |
| T-VAL-04 | FR-VAL-04 Reviewer info request | M4 | ✅ | ☐ |
| **M7 Scoring** | | | | |
| T-SCORE-01 | FR-SCORE-01 Permitted research sources | M4 | ✅ | ☐ |
| T-SCORE-02 | FR-SCORE-02 / BR-F-1 Score formula | M4 | ✅ | ☐ |
| T-SCORE-03 | FR-SCORE-03 Knockout rules | M4 | ❌ | ☐ |
| T-SCORE-04 | FR-SCORE-04 / BR-F-2 Ranking and top 3 | M4 | 🟡 | ☐ |
| T-SCORE-05 | FR-SCORE-05 Config version stored | M4 | ✅ | ☐ |
| T-SCORE-06 | BR-F-3 "Below threshold" padding | M4 | ❌ | ☐ |
| **M8 Reviewer** | | | | |
| T-REV-01 | FR-REV-01 Case view | M2 | ✅ | ☐ |
| T-REV-02 | FR-REV-02 Adjust with justification | M2 | ✅ | ☐ |
| T-REV-03 | FR-REV-03 Notes and summary | M2 | ✅ | ☐ |
| T-REV-04 | FR-REV-04 Approve or return | M2 | ✅ | ☐ |
| T-REV-05 | FR-REV-05 Case lock | M2 | ✅ | ☐ |
| **M9 Configuration** | | | | |
| T-CONF-01 | FR-CONF-01 Criteria, weights, points | M4 | ✅ | ☐ |
| T-CONF-02 | FR-CONF-02 Thresholds and knockouts | M4 | 🟡 | ☐ |
| T-CONF-03 | FR-CONF-03 Weights total 100 | M4 | ❌ | ☐ |
| T-CONF-04 | FR-CONF-04 Versioning | M4 | 🟡 | ☐ |
| T-CONF-05 | FR-CONF-05 Manage destinations/sources | M4 | 🟡 | ☐ |
| T-CONF-06 | FR-CONF-06 Preview | M4 | ❌ | ☐ |
| **M10 Reports, AI, notifications, audit** | | | | |
| T-REP-01 | FR-REP-01 Report content | M2 | ✅ | ☐ |
| T-REP-02 | FR-REP-02 Online view and PDF | M2 | 🟡 | ☐ |
| T-AI-01 | FR-AI-01…03 AI draft (optional) | M2 | ❌ | ☐ |
| T-NOTIF-01 | FR-NOTIF-01 Email notifications | M2 | ❌ | ☐ |
| T-AUD-01 | FR-AUD-01 Audit log | M2 | ✅ | ☐ |
| **Cross-cutting** | | | | |
| T-SEC-01 | CSRF, security headers, server-side RBAC (NFR-SEC-03, 06) | M2 | ✅ | ☐ |
| T-TEST-01 | Automated unit and integration tests (56) | M4 | ✅ | ☐ |
| T-UI-01 | Improved home page and sliding login/sign-up page (responsive) | M3 | ✅ | ☐ |
| T-UI-02 | Dashboards redesign: sidebar app shell, bento cards for customer/owner, reviewer approval queue (release still only from the report page) | M3 | ✅ | ☐ |
| T-UI-03 | Landing "How it works" cards with CSS-drawn visuals; one violet + sky palette across landing, log-in/sign-up and dashboards | M3 | ✅ | ☐ |

## Operations
| Task | Description | Owner | Status | Reviewed |
|---|---|---|:-:|:-:|
| T-OPS-01 | Deploy to Vercel (HTTPS) | M3 | ✅ | ☐ |
| T-OPS-02 | Set demo account variables on Vercel and redeploy | M3 | ⏳ | ☐ |
| T-OPS-03 | Manual acceptance run (AC-39) and cross-browser smoke test (AC-41) | M1 | ⏳ | ☐ |
| T-OPS-04 | Release approval | M1 | ⏳ | ☐ |

## Summary
Must requirements: most implemented. Gaps against the FRD/SRS are listed honestly in `specs.md` and `release-checklist.md` §Known limitations, and are planned for the next iteration.
