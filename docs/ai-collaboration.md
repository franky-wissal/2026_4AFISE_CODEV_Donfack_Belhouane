# HOTEL EMPIRE – AI Collaboration

**Version:** 1.0  
**Status:** Draft – pending validation by both developers  
**Last updated:** 2026-12-02  
**Author:** Software Architect (OpenCode)

> **Do not create Claude Code configuration or documentation.**  
> Use OpenCode as the coding harness.  
> Never invent agent interactions or test results.

---

## 1. Human-AI Co-development Process

Each feature follows these 8 steps:

1. **Requirements analysis** – human defines what is needed
2. **AI proposal** – OpenCode proposes design/implementation
3. **Human validation** – both developers review and approve the proposal
4. **Implementation** – code is written
5. **Automated testing** – tests are written and run
6. **Code review** – both developers review the implementation
7. **Documentation** – docs/milestones updated
8. **Milestone validation** – milestone marked complete with evidence

---

## 2. OpenCode Agent Configuration

When supported, configure these specialized agents:

| Agent | Role | Responsibilities |
|-------|------|-----------------|
| **Software Architect** | Architecture & design | Review Clean Architecture layering, ADRs, dependency rules, shared contracts |
| **Hotel Domain Expert** | Domain knowledge | Validate domain model, business rules, entity relationships, status transitions |
| **Frontend Developer** | Next.js/React/Phaser | Review Phaser scenes, React components, Tailwind UI, API consumption |
| **Backend Developer** | NestJS/Prisma/PostgreSQL | Review controllers, services, repositories, migrations, API implementation |
| **QA Engineer** | Testing | Review test strategy, coverage, E2E scenarios, test fixtures |
| **Code Reviewer** | PR reviews | Review pull requests for quality, standards, contract compliance |

### How to configure agents (when supported)

OpenCode agents are configured through the coding harness. Document actual configurations used here as they are applied:

```
Agent: Software Architect
Trigger: architecture decisions, Clean Architecture reviews, shared contract changes
Status: pending configuration

Agent: Hotel Domain Expert
Trigger: domain model changes, business rule validation
Status: pending configuration

Agent: Frontend Developer
Trigger: Phaser/React/Tailwind implementation, UI reviews
Status: pending configuration

Agent: Backend Developer
Trigger: NestJS/Prisma/API implementation, database reviews
Status: pending configuration

Agent: QA Engineer
Trigger: test strategy, test writing, coverage checks
Status: pending configuration

Agent: Code Reviewer
Trigger: pull request reviews, code quality
Status: pending configuration
```

---

## 3. Documentation of Actual Agent Usage

As agents are used, record here:

| Date | Agent | Task | Outcome | Human validated |
|------|-------|------|---------|-----------------|
| | | | | |
| | | | | |

> **Rule:** Never invent agent interactions or test results. Only record what actually happened.

---

## 4. AI-Generated Content Rules

1. All AI-generated code must be reviewed by a human before merging.
2. AI-generated documentation must be validated against the shared domain model and API contracts.
3. No AI agent may modify `docs/api-contracts.md` or `docs/domain-model.md` without both developers' approval.
4. Test results claimed in docs/milestones must be real, executed results — never invented.

---

## 5. Handoff Between AI and Humans

- **AI proposes** → **Human validates** → **AI implements** → **Human tests** → **Human reviews** → **Human documents**
- The human remains accountable for all decisions.
- AI assists; humans decide.

---

## 6. Milestone Validation Evidence

For each milestone, collect:
- [ ] Requirements analysis notes
- [ ] AI proposal summary
- [ ] Human validation confirmation (both developers)
- [ ] Implementation diff (PR link)
- [ ] Test results (coverage reports, test runs)
- [ ] Code review approval (both developers)
- [ ] Updated documentation
- [ ] Milestone sign-off (both developers)

---

## 7. Prohibited

- [ ] Do not create Claude Code configuration or documentation.
- [ ] Do not invent agent interactions.
- [ ] Do not invent test results.
- [ ] Do not allow AI to unilaterally change shared contracts.
- [ ] Do not skip human validation before implementation.