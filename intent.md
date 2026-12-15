# Intent

## Vision
Give people in Pakistan an honest, explainable answer to the question *"Which country gives me the best chance to work, study, join family or invest abroad?"*, backed by a human assessor rather than a black-box calculator.

## Problem
Prospective migrants compare countries by hand using scattered calculators that check nothing. Consultancies apply rules inconsistently, cannot explain recommendations, and keep no record of who decided what. Customers' sensitive documents are often shared over insecure channels.

## Target users
| User | Need |
|---|---|
| **Customer** – Pakistan-based applicant, 16–80 | Simple online application, secure document upload, clear top-3 recommendation with reasons |
| **Reviewer / Assessor** – consultancy staff | One workspace with data, documents and suggested scores; accountable approval |
| **Business Owner** – consultancy owner | Control of rules, fees and staff; visibility of business volume |

## Business objectives
1. Sell paid assessments online end to end (BO-1).
2. Make results consistent and explainable (BO-2).
3. Ensure a human approves every released report (BO-3).
4. Give the owner a live overview (BO-4).
5. Let the owner change rules without code (BO-5).
6. Keep every customer's data private (BO-6).

## Product scope
**In:** signup/login, three fixed roles, role dashboards, customer profile, multiple applications (one category each), document upload, fixed fee with mock payment, reviewer verification and scoring, configurable scoring rules, top-3 recommendation engine for 7 countries × 4 categories, versioned reports with reviewer approval and release, reviewer management, audit log.

**Out:** visa filing or representation, real payments and refunds, guaranteed outcomes, researched official criteria for every pathway (release 1.0 uses labelled sample rules), the optional AI agent, email/SMS notifications.

## Core functionality
1. Customer applies, uploads evidence, pays (mock).
2. Owner assigns a reviewer.
3. System suggests scores from configured rules; reviewer verifies, adjusts with reasons, or requests information.
4. System ranks the countries; reviewer completes the assessment with comments.
5. Reviewer approves and releases the report; customer reads the top 3 and why.

## Constraints
- Delivery deadline: 15 December 2026 (same day as requirements sign-off).
- Four-person student team using the AWS AI-DLC process (AI proposes, people validate).
- No paid services: mock payment, SQLite, no cloud AI.
- Runs on a standard laptop with Node.js ≥ 22.5.

## Agreed assumptions
- Customers are in Pakistan; fees are in PKR (D-006).
- Destinations: Canada, Australia, UK, Germany, New Zealand, USA, Italy (D-002); categories: Skilled work, Study, Family/Spouse, Business/Investment (D-003).
- Hybrid scoring: system suggests, reviewer verifies and may override with a reason (D-010).
- The Reviewer is the brief's "authorized assessor" and the only approver (D-009).
- Shipped scoring rules are illustrative samples, clearly labelled, editable by the owner, and linked to official portals (D-015).
- Results are preliminary guidance, never a visa guarantee.

All decisions with dates are in [`docs/decision-log.md`](docs/decision-log.md). Full requirements are in [`docs/SRS.md`](docs/SRS.md).
