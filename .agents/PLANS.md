<!-- SYNCED FROM KITT — do not edit in a consumer repo. Local edits are overwritten by the next sync and their reasoning is lost; change KITT instead. -->

# Implementation Plan Template

> Use this template for **non-trivial** implementation work. **Do
> not begin implementation until the plan is approved** — by David in words, or
> by his standing approval of a plan that passes the start test
> ([`../docs/ai-context/agent-working-rules.md`](../docs/ai-context/agent-working-rules.md#plan-before-implementation-rule),
> *Plan-before-implementation rule*, the only statement of that test).
> Trivial, well-scoped fixes don't need the full template; a "bug fix" that is
> really a behavior change does. A feature David has declared **prototype
> phase** gets a short plan for its **first version** only — the design
> question it exists to answer, the hypothesis it tries, the surface it shows,
> what it leaves out — reviewed by Astra and approved like any other;
> later versions get none unless he asks (working-modes.md, *The prototype
> phase, per feature*). **For that short plan, those four items are the whole
> plan**: it runs the Preflight's increment test — what this version makes
> true, what bounds it, how completion is recognised — and none of the other
> three checks, and none of the sections below apply to it; at that length it
> is its own summary, and David reads all of it. It is still
> written to `docs/plans/PLAN_<SLUG>.md`, so the loop's digest line works
> unchanged; a later version David asks a loop for gets the same short plan.
>
> **Where an approved plan lives:** committed under `docs/plans/` on its
> feature branch once the disclosure check passes, merging with the first
> increment's PR — or, under the acceptance lock, with the acceptance PR that
> precedes it ([`planning-contract.md`](../docs/ai-context/planning-contract.md),
> section 9); a draft stays in the working tree, ignored, until
> approval ([`core/claude-core.md`](core/claude-core.md) Planning rule 3).
>
> *(Path note: this lives under the repo's existing `.agents/` agent-facing
> directory, alongside `.agents/memory/`.)*

---

## Preflight: is this a plan, or a direction?

**Run the increment test before filling in anything below** —
[`../docs/ai-context/working-modes.md`](../docs/ai-context/working-modes.md#the-increment-test)
defines it, and it asks what this increment makes true, what bounds it, and how
completion will be recognised. **Universal wording and independently shippable
phases are reasons to examine the boundary, never grounds for an automatic
split** (#124, 2026-09-18): a bounded requirement may legitimately hold across
many paths. Where the boundary is genuinely wrong, recommend the split and its
benefit — David decides changes to agreed scope. Scope that arrives *later* — during planning
or during review — is framed **now vs. next**, defaulting to **next** unless
this plan cannot be *correct* without it. Adding it because the end state
needs it is what the direction is for.

**Then, before drafting Problem/Direction below, run the affected-surface
inventory** —
[`working-modes.md`](../docs/ai-context/working-modes.md#the-affected-surface-inventory-david-2026-08-13)
defines it. If this plan touches a *pattern* (a permission shape, a
derivation rule, a naming convention) rather than one call site, name the
class and write the mechanical oracle
(`git grep -n`, which searches the tracked set; for the uses of a
TypeScript declaration where the map is adopted and enabled, its symbol query
beside it — [`agents-core.md`](core/agents-core.md), *Query the structure
before you change it*) that finds every instance before scoping the plan — the hit list is what the plan's scope is drawn
from, not a recalled inventory. Note the oracle and its result as a Settled
Decision even when it finds nothing new.

**If the class genuinely cannot be mechanized** — a semantic pattern with no
searchable signature — record *that* as the Settled Decision and route the
scope call to judgment/escalation, exactly as the class-sweep protocol does
at fix time. What is not acceptable is running a nominal search that does not
find every instance and then claiming inventory-backed scope.

**Then, for every sentence claiming a set is complete, a behavior inert, or a
state unreachable, apply the claim-oracle rule** —
[`working-modes.md`](../docs/ai-context/working-modes.md#a-completeness-claim-carries-its-oracle-or-it-is-not-a-claim-david-2026-08-25):
*where is this enforced?* Two answers satisfy it. An **oracle** — executed
against this revision, its real output recorded, and the plan stating how that
output maps to the claim; naming a search is not running one, and an output a
careful reader could sort two ways establishes nothing. Or a **construct** —
a predicate, type, schema constraint, or runtime refusal *in the shipped
system*; a table row in the plan is prose in a grid, not a construct. Anything
else ⇒ add the construct or write the property as an open uncertainty rather
than a Settled Decision. "Unsupported by convention" is not "unreachable by
construction" — say which one you have. Naming the mechanism in a clause
satisfies this without specifying it, which is what keeps it clear of the
specification test below. **A test is not a construct** — it detects rather
than prevents, so a property backed only by a future test is written as
*checked*, never as *cannot*.

**Then, for every line you write below, apply the specification test** —
[`working-modes.md`](../docs/ai-context/working-modes.md#a-plan-specifies-invariants-not-implementation-david-2026-08-12):
*if the plan never mentioned this, what would catch it?* Compiler, test
suite, or diff review ⇒ leave it out; nothing ⇒ that is what this document is
for. State invariants, not call-site lists or test assertions. Keep full depth
on the four uncatchable categories: data model and migration shape, security
and privilege boundaries, sequencing between separate plans, and product
semantics.

## Two readers, one file

A plan has two readers, and it is written for both in one file (David,
2026-11-25). **David reads the Summary**, which is the first
section — and approves on it, when the start test sends the plan to him. **Astra, the Fable assessor and the builder work from everything
below it**, which keeps its full depth. The split costs the detail nothing: it
removes what was written twice and what no reader used.

- **Every fact is written once.** The scope the gate agreed (direction, product
  intent, must-not-change, settled decisions) *is* the Problem to Settled
  Decisions block below, never a second copy above it, and never fenced as a `plan-oracle` block:
  the loop's oracle is the scope file the gate wrote, and these sections grow
  as planning adds to them (`plan-review-loop`, *Assessing the plan*). The gate's
  now/next/never boundaries and ceremony tier are one line each at the end of
  Settled Decisions.
- **The Preflight has no section.** Its checks run; each result that bears on
  the plan is a Settled Decisions line (or an open uncertainty), as the
  Preflight already says.
- **A section marked "when it applies" is left out entirely when it does not**
  — no heading, no "n/a" paragraph.
- **There is no list of files inspected and no standalone account of current
  or runtime behaviour.** The reviewer reads the repository itself; a fact
  about today's behaviour that the design depends on is stated in Proposed
  Design, once.

## Summary for David
The only part David is asked to read. When the start test sends the plan to
him (`agent-working-rules.md`, *The start test*), it is what he approves, and
his approval of it approves the whole plan; when the plan starts on his
standing approval, it is what he is shown as the build begins. Plain product
English, no code names, **about 250
words plus the questions**, seven items in this order:

1. **Problem** — one or two sentences.
2. **What you get** — what will be true in the product afterwards, as things
   he can see or do.
3. **What it leaves out** — one line.
4. **Questions for David** — each under its question ID with the
   recommendation, the same ID and wording as in the section of that name
   below; or "none".
5. **Answered on my recommendation** — each question the question test
   called obvious (`agent-working-rules.md`, *Which question is his*), one
   line: the question, the answer taken, what it follows from; or "none".
6. **How you'll check it** — what he will click through at UAT.
7. **Costs and risks that are yours** — a paid run that would hit a stop of the paid-run rule (`uat-doc-format.md`, *Lanes*: a run whose worst case is $10 or more, a task past $10, or the month past $100), anything irreversible, a
   user-facing shortfall he is asked to accept, a tie settled over a dissent;
   or "none".

**Anything that is David's to decide appears here** — a product choice or
user-facing consequence the question test makes his, money, the irreversible list. Purely technical
detail is the only thing the Summary may leave out. It is written last, from
the finished detail, and **the reviewer checks it against the detail on every
exchange**: a Summary that omits something that is his, or says something the
detail does not, is a defect in the plan.

## Problem
What problem are we solving? Include the concrete user/admin/runtime symptom.

## Direction
Which direction does this plan serve? Link it, and say in one sentence what
this increment makes true that wasn't true before. If there genuinely is no
direction — some work stands alone — say so explicitly rather than leaving
this blank.

## Product Intent
What outcome does David want? (If you're unsure of the intent, ask David before
planning further — don't guess.) State it as what **this increment** makes
true. The end state belongs in the Direction above, not here.

**In a repository with the acceptance lock enabled, a production-phase plan
numbers each item and assigns it to the implementation increment that
delivers it**, and carries the line `Acceptance lock: required` under its
title. Each item becomes at least one test that drives the product as a user
would, merged before the build
([`planning-contract.md`](../docs/ai-context/planning-contract.md), section 9):

```markdown
- PI-1 [increment 1]: a visitor can share a fact from its page.
- PI-2 [increment 2]: the shared card shows the fact's text.
```

## Must Not Change
Invariants and out-of-scope behavior — what should explicitly stay the same.
Numbered `MNC-n [increment k]` under the same rule; an invariant already true
today is normally assigned increment 1.

## Settled Decisions
Decisions already made during the pre-plan conversation, and why (design
choices, trade-offs resolved before writing this plan). These four sections
— Direction, Product Intent, Must Not Change, Settled Decisions — are the
oracle a reviewer checks the eventual implementation PR against, verbatim
— sanitized instead, saying so, for a plan that failed the disclosure check
([`core/claude-core.md`](core/claude-core.md) Pull requests rule 3) (see
[`docs/engineering/code-review.md`](../docs/engineering/code-review.md#the-review-oracle-the-pr-body)).

## Source-of-Truth Analysis
*When it applies: the plan adds a source of truth, or touches a concept that
has more than one.* Identify the source of truth for each such concept, call
out the duplicate or conflicting sources, and confirm you won't create a new
one. (E.g. `facts.*` is active enrichment truth; the Visual Concept is the
authoritative scene; the render-time plan/compiler is the prompt source of
truth.)

## Proposed Design
The target architecture and why it fits the existing repo; the behaviour after
the change, edge cases included; and any fact about today's behaviour the
design depends on. **The specification test governs every line**: what a
compiler, the test suite or diff review would catch is left out, however
natural it is to write down. Full depth stays on the four uncatchable
categories — data model and migration shape, security and privilege
boundaries, sequencing between separate plans, and product semantics.

## Data Model and Migration Impact
*When schema or stored data changes.* Migration/backfill/idempotency/
rollback/observability and the old/new/partial/failed/skipped/no-op row-state
matrix. (See `docs/engineering/migrations-and-backfills.md`.)

## Admin/User UX Impact
*When anything a person sees changes.* UI states, copy, and
loading/empty/error/partial/skipped states. For async work, specify the
per-item + aggregate status surface. Note any moderation implications.

## Security, Permissions, and Validation
*When a route, a permission, a validation boundary or an audit need is
touched.* Server-side checks, route protection (`requireAdmin`/`requireRole`),
validation schemas, and audit needs.

## Testing Plan
Automated tests, plus a UAT section for the judgement residue only — a screen fact
is an assertion in the same PR, or a `capture` step when only pixels hold it,
never a manual step
([`uat-doc-format.md`](../docs/tests/uat-doc-format.md#lanes-where-each-step-is-verified-david-2026-10-07)).
Tests must prove the **general invariant**, not only
the reported example, with negative cases — named as invariants, never as a
list of assertions. Each is the cheapest test that shows the behaviour, and is
seen to fail before it merges ([`test-worth.md`](../docs/engineering/test-worth.md)).
Name the runner commands (see `docs/tests/TESTING.md`).

## Implementation Steps
Break into small, ordered steps — the smallest coherent change that satisfies the
intent. Under the acceptance lock the steps start with the acceptance PR, and
each numbered increment is one implementation PR (`planning-contract.md`,
section 9).

## Risks and Mitigations
Technical/product risks and how the implementation reduces them. A risk David
is asked to accept is also item 7 of the Summary.

## Questions for David
Only questions that require product-owner judgment, each under its
question ID (`Q1`, `Q2`, … — the ID it already has if it was asked in chat,
else the session's next unused one; `claude-core.md`, interaction rule 4)
with a recommendation beside it — this section is where a question that is his
reaches him, with the approval ask, and which question is his is the question
test's to say (`agent-working-rules.md`, *Which question is his*); a consequence a settled decision already
covers is not one (`agent-working-rules.md`, *A reversible choice proceeds on the recommendation*). Do **not** ask David questions
the repo can answer (resolve those yourself and note the resolution). The
Summary's item 4 repeats each question for him; this section may carry the
supporting detail the reviewer needs.

## Definition of Done
A concrete pass/fail checklist — including "the intended behavior can be exercised
in the product." It points at the Testing Plan for what the tests prove and
restates none of it. Under the acceptance lock it includes that no item of the
feature is still `pending`.
