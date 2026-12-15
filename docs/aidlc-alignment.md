# AI-DLC Process Alignment

**What this file covers:** *how* we build the project. We follow the AI-Driven Development Life Cycle (AWS AI-DLC) as taught in the course (Session 7).
**What it does not cover:** *what* we build. Requirements come only from the assignment brief (`docs/assignment-requirements.md`) and the agreed decisions (`docs/decision-log.md`).

Written in our own words; see the AWS references at the end for the original method.

## Core principle

AI proposes plans, questions, designs, code and tests. **People validate.** Generated work becomes accepted work only after verification with recorded evidence. AI never becomes the accountable client, assessor or release authority.

AI-DLC describes how we develop. It does not require AI inside the product: the scoring engine can be plain programmed rules, and the in-product AI agent stays optional (as the brief says).

## Phases and how our work maps to them

| AWS AI-DLC phase | Purpose | Our project work | Main outputs |
|---|---|---|---|
| **Inception** | Clarify business intent, organise the work | Requirements interview, BRD/FRD/SRS, domain model, architecture, UI and database design, task breakdown, team allocation | `intent.md`, `specs.md`, `design.md`, `tasks.md`, SRS, decision log, `GLOSSARY.md`, ADRs |
| **Construction** | Build designs, code and tests from validated context | Small increments, each reviewed and verified | Code, tests, `test-results.md` |
| **Operations** | Release and operate under control | Deployment, release checks, demo | `release-checklist.md`, deployment notes |

Clarifications and design decisions can recur in any phase. We record them in the decision log instead of silently changing scope.

## Vocabulary as we use it

| Term | Meaning in this project |
|---|---|
| **Mob Elaboration** | The team reviews AI-drafted requirements together and resolves open questions |
| **Mob Construction** | The team reviews important designs and code changes together |
| **Unit of Work** | A manageable capability, e.g. document upload or report approval |
| **Bolt** | A short, focused implement-and-verify cycle inside a Sprint |
| **Sprint** | Our Scrum delivery container |
| **Persistent context** | Versioned requirements, decisions, designs and tests in this repo, so any session or teammate can continue the work |

## Work item states

**Inception:** Proposed → Under clarification → Defined → Under review → Approved for construction (or Rejected).

**Construction:** Specified → Planned → Implemented → Under verification → Accepted (or Needs repair, then back to Implemented).

Tracked with GitHub Issues labels and `tasks.md`.

## Rules we apply to every change

- Each bounded task states its context: requirement, existing code, business rules, acceptance criteria, technical boundaries and expected output.
- AI explains its assumptions before changing code; a person reads the diff.
- Test expectations come from approved requirements or worked examples, never from the generated code itself.
- Every change is traceable: requirement → implementation → test → release evidence.
- AI-assisted work is recorded (commit co-author lines, decision log).
- Only synthetic or permitted data; no credentials in prompts or in the repo.
- Done means a verified outcome, not a large amount of generated code.

## Team roles (4-person team)

The course defines six accountable roles; AI assists each one but is never accountable. With four members, roles are combined:

| Member | Roles | Primary responsibility | AI assistance |
|---|---|---|---|
| Member 1 – Muhammad Hasan Najeeb | **Product Owner / Client** + **Business Analyst** | Value, priorities, acceptance; business rules, exceptions, traceability | Organise alternatives, draft questions and requirements |
| Member 2 – Muhammad Umer | **Architect / Developer** (backend, database, security) | Design, API, data model, scoring engine, integrations | Propose designs and code changes |
| Member 3 – Rehan Ahmed | **Developer** (frontend, integration) + **Operations / Coordinator** | UI pages and flows; release, dependencies, risks, deployment | Propose UI code; draft configuration |
| Member 4 – Muneeb Jilani | **QA / Evaluation lead** + **Domain assessor / Source owner** | Independent tests and release evidence; checks researched rules and sources, acts as test Reviewer | Suggest tests, analyse failures, summarise evidence |

Separation rules: QA (Member 4) writes no production code, so testing stays independent; every important change is reviewed by someone other than its author.

## References

1. AWS, *AI-Driven Development Life Cycle: Reimagining Software Engineering* (2025), aws.amazon.com/blogs/devops/ai-driven-development-life-cycle/
2. AWS, *Open-sourcing Adaptive Workflows for AI-DLC* (2025)
3. AWS, *Building with AI-DLC using Amazon Q Developer* (2025)
