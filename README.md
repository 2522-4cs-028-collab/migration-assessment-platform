# Migration Assessment Platform

A web application where customers in Pakistan pay for a **preliminary migration assessment**. They submit their profile and supporting documents for one migration category. The system scores them against configurable rules for **Canada, Australia, the United Kingdom, Germany, New Zealand, the United States and Italy**, and a human reviewer verifies the evidence and approves a report recommending the **three best destinations**, with an explanation.

University Software Engineering project (4-person team), built with the AWS AI-DLC process.

**Live demo:** https://software-engineering-project-gamma.vercel.app (Vercel; demo database is temporary, see [docs/deployment.md](docs/deployment.md))

> Results are preliminary guidance only, not legal advice and not a visa guarantee. The shipped scoring rules are **illustrative samples**, not official criteria. Visa filing is out of scope.

## Project documents

| File | Contents |
|---|---|
| [intent.md](intent.md) | Vision, problem, users, objectives, scope, constraints, assumptions |
| [specs.md](specs.md) | Functional and non-functional specifications, permissions, workflow, validation, scoring |
| [design.md](design.md) | Architecture, stack, routes, ERD, UML diagrams, security architecture |
| [tasks.md](tasks.md) | Phases, epics, tasks, dependencies, estimates, owners, status |
| [test-results.md](test-results.md) | Test strategy and real test run results |
| [release-checklist.md](release-checklist.md) | Release verification and known limitations |
| [docs/requirements/](docs/requirements/) | **Submitted BRD, FRD and SRS v1.0 (RPAP, PDF)** |
| [docs/SRS.md](docs/SRS.md) | Earlier working draft (superseded) |
| [docs/decision-log.md](docs/decision-log.md) | Every agreed decision with date |
| [docs/assignment-requirements.md](docs/assignment-requirements.md) | Assignment brief as numbered requirements |
| [docs/aidlc-alignment.md](docs/aidlc-alignment.md) | How the team applies AI-DLC |
| [docs/deployment.md](docs/deployment.md) | Going live: Cloudflare Tunnel (demo) or Render |
| [docs/submission-guide.md](docs/submission-guide.md) | What to submit and how to give the live demo |

## Requirements
- Node.js **22.5 or newer** (uses the built-in `node:sqlite`)
- npm

## Setup and run

```powershell
npm install
copy .env.example .env
```

Edit `.env`: set `SEED_OWNER_EMAIL` / `SEED_OWNER_PASSWORD` (and optionally the reviewer pair) to your own values. Passwords must be at least 8 characters. Then start the app (it creates the database, sample rules and these accounts automatically):

```powershell
npm start
```

Open http://localhost:3000. To share a public HTTPS link for a live demo, run `npm run tunnel` in a second terminal (see [docs/deployment.md](docs/deployment.md)).

- **Customers** sign up on the site.
- **Business Owner** logs in with the `SEED_OWNER_*` credentials.
- **Reviewers** are created by the Business Owner (Reviewers page) or seeded with `SEED_REVIEWER_*`.

## Run the tests

```powershell
npm test
```

56 automated unit and integration tests. See [test-results.md](test-results.md).

## Demo script (about 10 minutes)
1. **Customer:** sign up → fill profile (phone `03001234567`, CNIC `12345-1234567-1`) → *New assessment* → choose **Skilled work** → fill details → upload a PDF → *Proceed to payment* → choose JazzCash, simulate **failure** (shows retry), then **success**.
2. **Business Owner:** dashboard shows the new application under "Waiting for reviewer" → assign the reviewer. Show *Score configuration* (thresholds, weights, bands, sample-rules labels) and the *Audit log*.
3. **Reviewer:** open the application → open the document → in *Assessment and scoring*, tick **Verified** on criteria → change one score **without** a reason (refused), then with a reason → optionally *Request more information* and show the customer side → *Complete assessment* with comments → preview the draft → release **without** the tick (refused) → tick and **Approve & release**.
4. **Customer:** open the report: top 3 destinations, reviewer comments, per-country breakdown, sources, disclaimer.
5. **Security:** while logged in as another customer, try the first customer's application URL → "not found".

## Project structure

```
src/
  app.js            Express app: sessions, CSRF, headers, routers, errors
  server.js         Entry point
  db.js             SQLite schema, transactions, audit helper
  seed-data.js      Countries, categories, sample scoring rules
  domain/           Pure logic: scoring.js, workflow.js, fields.js
  services/         auth, applications (docs, payment), assessment (scores, reports), catalog (config)
  routes/           auth, customer, reviewer, owner, shared (documents)
  views/            EJS templates
  public/           CSS
scripts/seed.js     Creates catalogue and staff accounts from .env
test/               unit/ and integration/ tests
docs/               SRS and supporting documents
```

## Backup
Stop the server and copy `data/app.db` and the `uploads/` folder. To restore, put both back.
