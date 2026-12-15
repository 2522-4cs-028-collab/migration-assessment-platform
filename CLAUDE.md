# Migration Assessment Platform

University Software Engineering project: a web platform that assesses customers' migration pathways and recommends three relocation destinations, with mandatory human review before any report is released.

## Project rules

- **What to build** comes only from the assignment brief (`docs/assignment-requirements.md`) and `docs/decision-log.md`. **How to build** follows AWS AI-DLC (`docs/aidlc-alignment.md`): AI proposes, people validate.
- Stack: Node.js ≥ 22.5, Express 5, EJS, built-in `node:sqlite`, Multer. Commands: `npm start`, `npm run seed`, `npm test`.
- Business logic lives in `src/domain` (pure, unit-tested) and `src/services` (authorization + transactions + audit). Routes stay thin.
- Every object access must go through the service-level ownership/assignment checks; forbidden objects return 404.
- Form fields keyed by numeric IDs must use a `k` prefix (`c[k12]`), because the body parser turns numeric keys into arrays.
- Keep the six root artifacts (`intent.md`, `specs.md`, `design.md`, `tasks.md`, `test-results.md`, `release-checklist.md`) and `docs/requirements/` (BRD, FRD, SRS) in sync with changes. Never mark a test passed unless it was run.
- Scoring rules are illustrative samples; never present them as official immigration criteria.

## Agent skills

### Issue tracker

Issues live in GitHub Issues (2522-4cs-028-collab/migration-assessment-platform), managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
