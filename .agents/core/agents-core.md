<!-- SYNCED FROM KITT — do not edit in a consumer repo. Local edits are overwritten by the next sync and their reasoning is lost; change KITT instead. -->
# Agent instructions — portable core (all agents)

<!--
  SYNCED FILE — do not edit in a consumer repo.

  This file is the fleet-wide, cross-agent half of the routing constitution.
  It is maintained in the KITT repo and vendored into every consumer
  repo by the KITT sync. An edit made here in a consumer repo is
  overwritten by the next sync; change KITT instead.

  Unlike CLAUDE.md, AGENTS.md does not support eager file imports, so a
  consumer's AGENTS.md LINKS here rather than importing. That matches how
  AGENTS.md already works — it is a routing file whose job is to send an
  agent to the right document — but it means this file must be readable
  standalone, by an agent that arrived from a link with no other context.
  Write it that way.

  What belongs here: the cross-agent working agreement, planning and
  implementation standards, technical priorities, engineering principles.
  What belongs in the consumer's AGENTS.md: the product's context-reading
  routes, its subsystem map, and its setup/verification/CI commands.
-->

> **Who this is for.** Every AI agent working in a repo governed by
> KITT — Codex, Claude Code, Replit, and whatever comes next. It tells
> you **how to behave and what is non-negotiable**, independent of which
> product you are working on. The repo's own `AGENTS.md` carries the product
> half: what this product is, where its truth lives, and how to build and
> test it. Read both.

> **One source of truth for all agents.** These rules are shared. Claude
> Code's `CLAUDE.md` holds only Claude-specific ceremony and defers here for
> every cross-agent principle. When a shared rule changes, it changes in
> KITT — never as a forked copy in one agent's own file or private
> memory.

## Working agreement with David

David is the product owner. **Do not implement major changes from a non-trivial
plan until that plan is approved** — by David in words, or by his standing
approval of a plan that passes the start test (David, 2026-12-18;
[`agent-working-rules.md`](../../docs/ai-context/agent-working-rules.md#plan-before-implementation-rule),
*Plan-before-implementation rule*, the only statement of the test). The
scope is agreed with him in words first, every time. An ambiguous nudge or another
agent's approval is neither. A feature David has declared
**prototype phase** has a short plan for its **first version**
only; later versions have none unless he asks (below, and working-modes.md
*The prototype phase, per feature*). A choice that is yours to recommend and
not on the irreversible list proceeds on the recommendation and is reported,
wherever it arises — in a plan, a bugfix, a review round, a merge (David,
2026-10-21, widening the 2026-10-10 rule from "inside an approved plan");
what the irreversible list names, a scope, a plan the start test sends to
him, a question the question test makes his, and an action a question of David's raised still ask (a question of his is
answered, and nothing is done on it until he says go:
[`agent-working-rules.md`](../../docs/ai-context/agent-working-rules.md#a-question-is-answered-then-it-waits-david-2026-12-29)), mid-flight scope is taken as *next* and
reported, and a bugfix's regression test is never such a choice (`working-modes.md`, *Per bug — the loop*, step 3 and its carve-out)
([`agent-working-rules.md`](../../docs/ai-context/agent-working-rules.md#a-reversible-choice-proceeds-on-the-recommendation-david-2026-10-10)).
Full working rules:
[`docs/ai-context/agent-working-rules.md`](../../docs/ai-context/agent-working-rules.md).

**Every time David reads is in Mountain time, never UTC** (David, 2026-12-17) — every agent, every surface he reads —
labelled MST or MDT as the date requires: a timestamp from GitHub, a log or a
schedule is converted before it goes into chat, a PR body, a report or an issue
comment. A tool input that needs UTC or an IANA zone still takes it; only what
he reads changes.

**Two working modes — the ceremony in force is always visible, never silent.**
Default is **feature mode** (scope → plan → approval, his or standing → full build → PR; under the acceptance lock an acceptance PR precedes the build, [`planning-contract.md`](../../docs/ai-context/planning-contract.md), section 9). **Bugfix
mode** is a lightweight fix-and-commit path. For Codex, David turns it on by
saying so (e.g. a prompt starting **"Bugfix mode:"**); absent an explicit
signal you are in feature mode. (Claude routes by request shape with an
announced, vetoable classification — see the mode-entry section of
working-modes.md.) Read
[`docs/ai-context/working-modes.md`](../../docs/ai-context/working-modes.md) for the full
contract of each and how to switch between them. **A feature also has a
phase, prototype or production, declared per feature in this repo's
`docs/ai-context/overlay-declarations.md`** (David, 2026-09-26): a change
touching only prototype-phase features is outside the code-review loop
(its first version still runs the planning loop), and a change touching any
production-phase feature is in the standard loop for the whole PR, unless it is a class outside that loop (working-modes.md, *Two classes outside the review loop*, which holds the display fix David asked for). The rule is working-modes.md, *The prototype phase, per feature*.

**End-of-feature documentation.** Follow
[`docs/ai-context/documentation-workflow.md`](../../docs/ai-context/documentation-workflow.md).
**The per-merge close-out judgement is retired (David, 2026-08-20)** — the
heavyweight harvest now runs **batched at `/maintenance`**, covering every
production-phase feature merged since the last pass (a prototype-phase
feature waits for its flip), or whenever David asks. What a production-phase
feature's close-out owes instead is cheap and unconditional: a **harvest-notes comment
on the feature's workstream issue** — decisions and why, alternatives
rejected, gotcha candidates — so the batched pass inherits the session's
context. Process PRs get no harvest. This is distinct from a one-off
"remember this" (immediate targeted persistence), which never waits for a
batch.

**Workstream tracking.** Every unit of work — feature, bugfix, ad-hoc doc
harvest (the batched harvest at `/maintenance` has none of its own) —
has a GitHub issue as its spine, tracked on a private Project board and kept
current via `stage:`/`waiting:`/`mode:` labels — with **four** exceptions.
*Sensitive/disclosure-carve-out work* never becomes a public issue and is a
private draft Project item instead — or, where it turned sensitive after its
issue opened, keeps that issue with sanitized tracking only
([`workstream-tracking.md`](../../docs/ai-context/workstream-tracking.md#what-must-never-happen)). *David's Replit tweaks* — display-only UI
changes he makes himself during UAT — carry no issue of their own: like every
change to `main` since his ruling of 2026-10-03 (*"Yes, everything goes
through a pull request"*), each arrives as a pull request, and that PR is its
record. A tweak Replit commits on the Repl's own `main`, which the Repl tracks,
cannot be pushed, so Claude moves it to a branch through the connector and
opens the PR from there, never dropping it unless David says to. What reviewing one *finds* beyond the tweak is ordinary work and gets
an issue like anything else. *A sync PR*, delivering KITT's payload to a
consumer, carries no issue either: it delivers fleet machinery rather than a
workstream, and is Trivial by David's standing declaration
([`working-modes.md`](../../docs/ai-context/working-modes.md), *Trivial*). *A
display-fix PR* — a change David asked for to how one screen looks or reads,
Trivial by his standing declaration (the same section, *The display fix*) —
carries none: its PR is its record, with `Refs #N` for the workstream whose
UAT run found it. Read
[`docs/ai-context/workstream-tracking.md`](../../docs/ai-context/workstream-tracking.md)
before opening or reviewing a PR — it covers the label conventions and what
must never happen (e.g. `Closes #N` for the PR's own workstream, which would
skip UAT), and when an issue is closed instead.

When asked to **plan**:
1. Inspect the repo first.
2. Identify source-of-truth boundaries.
3. Call out product ambiguities — one the question test makes David's
   (`agent-working-rules.md`, *Which question is his*) reaches him as a named
   item in the plan's approval readout; one with an obvious answer is
   answered on the recommendation and listed in the plan's Summary; a consequence a
   settled decision already covers is not asked (`agent-working-rules.md`, *A reversible choice proceeds on the recommendation*). Don't guess
   intent where the test makes it his.
4. Propose a phased plan — under the acceptance lock, with numbered items
   assigned to increments ([`planning-contract.md`](../../docs/ai-context/planning-contract.md), section 9).
5. Include tests and migration/backfill handling where relevant.

When asked to **implement** (an approved plan):
1. Re-read the approved plan + relevant `docs/ai-context/` files.
2. Confirm the affected files — where the repository's map is adopted and
   enabled, by its queries (*Query the structure before you change it*,
   below).
3. Make the smallest coherent change. Under the acceptance lock the PR
   delivers one increment and leaves the locked tests as they are
   ([`planning-contract.md`](../../docs/ai-context/planning-contract.md), section 9).
4. Run relevant tests.
5. Summarize what changed, what was tested, what remains risky, and the
   reversible choices taken on your recommendation, each with its way back
   (`agent-working-rules.md`, *How to summarize completed work*).

## Ringing David

David's phone rings when, and only when, work is waiting on him: a message
carrying `🛑 **NEED YOU** — <one-line ask>`, or `✅ **PLAN DONE** — <what
finished>` once the work he approved or asked for is finished and nothing of
yours follows it. Both start their own line. Progress, an answer to a question
of his, and a part finished with more to come ring nothing, and an ask already
rung and unchanged does not ring again. **One rule for every builder; only the
trigger differs**: Claude Code's hook reads the last message, while a builder
whose cloud runs no hooks (Codex, Neon) pipes its final message to
`scripts/needs-you-alert.mjs --builder <name>` before sending it, by the steps
on the front page of the repo's `AGENTS.md`. That page repeats them because a
session that opens nothing else still has to ring him. A reviewer, an assessor
and a subagent never ring him.

## Technical priorities

Prefer, in order:
1. Runtime correctness.
2. Durable data and source-of-truth boundaries.
3. Repository fit.
4. Migration and backfill safety.
5. Security, validation, permissions, and auditability.
6. Admin UX clarity.
7. Tests and regression protection: each one seen to fail, and worth keeping
   ([`test-worth.md`](../../docs/engineering/test-worth.md)).
8. Simplicity and scope control.
9. Observability and debuggability.

## Query the structure before you change it (David, 2026-10-14)

**In a repository whose map is adopted and enabled** — `.agents/map/config.json`
says `"adopted": true` and `"enabled": true` — the structural index is how you
learn what a change touches, and two moments require it:

- **Before editing a file in the map's indexed set**, run `node scripts/map.mjs
  deps <file>` and `node scripts/map.mjs dependents <file>`; before changing an
  exported declaration, also `node scripts/map.mjs dependents <file>#<name>`,
  which finds users behind barrels and aliases that text search misses.
- **At a class sweep** ([`working-modes.md`](../../docs/ai-context/working-modes.md),
  *A finding names an instance; the fix owes the class*) whose class is the uses
  of a TypeScript declaration, that symbol query is the mechanical oracle,
  beside `git grep`.

**An answer's `unresolved` section is yours to read by hand**; an empty
`resolved` section is not a clean answer while it lists anything. A query that
refuses because the index is stale is answered with `node scripts/map.mjs
build`, then the query again. Where the map is unadopted or disabled, this rule
does not apply. The tool, its contract and its back-out:
[`agent-legible-codebase.md`](../../docs/ai-context/agent-legible-codebase.md).

## Important product principles

- **Human-moderated decisions must not be silently overwritten by AI reprocessing.**
- **Runtime behavior must match admin preview and debug surfaces.**
- **Avoid duplicate sources of truth.**
- **Do not patch only the latest example — solve the general mechanism.**
- **A check earns its place only when the value can differ from what you
  intended — which requires something outside your control to have produced
  it.** A harness report, a network response, a real user, another program's
  output: observe those and refuse on disagreement. Everything a script gets
  from the agent that runs it — its argv, a file it authored following its
  own protocol, a ref or path it chose — falls into one of two kinds, and
  the rule differs (David, 2026-10-15, on KITT #211, where two
  assessments weighed an id the agent would have had to mistype against its
  own protocol: *"you are the one who would write the id"*):
  - **Derivable** — the script already holds every input needed to compute
    it (a receipt path from role and head). **Derive it; do not take it as
    input at all.** A check whose two sides you both own carries no
    independent information — it fails only when the code between them is
    wrong, and that code is exactly as likely to be wrong as the check
    (KITT #73: four review rounds on one flag, then the flag was
    deleted).
  - **A choice** — it encodes intent the script cannot know (`--role`,
    `--timeout`, `sync --to <repo>`). Take it. A cheap check that it is
    well-formed — non-empty, numeric where a number is expected, a path that
    exists — is catching the operator's own mistake, which is exactly the
    threat model, and stays. A defence against a *hostile* value of it — a
    planted symlink, a traversal, a hard link the operator would have to
    create on purpose, a file whose entries collide only if its author
    contradicts the format it is writing to — is not, and the response to
    such a finding is to decline it, not to guard (KITT #7: eleven
    findings and no added safety; #211: two assessments and a ruling, for a
    guard that was never written).
  **Ask who produced the value, never which directory the file sits in.** A
  script that parses a hook payload, a fetched document, a webhook body or
  another program's output is reading something it does not control, however
  local it looks — and where that script exists to *constrain* the producer,
  its input is adversarial by construction and validating it is the entire
  job. Getting this backwards disarms exactly the code that matters most.
  **And a consequence nobody would feel is not a consequence** (David,
  2026-09-11). Two classes follow, and findings in them are declined rather
  than fixed: **accounting precision**, where a miscount changes no decision
  — how many review rounds a loop ran is a gut-level trend, not an audit
  history, so machinery making such a count exact is pure cost; and **an
  agent's influence over its own tooling**, where the agent that runs a
  script is the only actor who could subvert its inputs and could equally
  just not run it. The controls against deliberate action are the
  server-side ruleset — whose required checks include the review gate that fails a findings round missing either
  assessment ([`claude-core.md`](claude-core.md), *Shared judgement on a
  review round*) and, where enabled, guards the locked acceptance tests
  ([`planning-contract.md`](../../docs/ai-context/planning-contract.md), section 9) — and the human working alongside, who reads the one
  line every authority-widening PR carries naming what latitude it grants
  (2026-09-14, when the human-merge gate was retired). Neither class is
  fixed because the diff would be small: each fix costs a review round, and the aggregate is never
  weighed at the moment one is chosen.
- **Prefer configuration in code.** By default a setting is a constant in
  the repository, reviewed and versioned with the code that reads it, so
  its history and the version it shipped with are kept. The database is for
  a setting that must take effect in the running product immediately, where
  a commit would be too slow or cumbersome (David, 2026-11-14: *"the right
  way to do things is in code unless it needs immediate impact in the
  product where it would be too long or cumbersome to do a new commit"*).
  Settings that shape an AI call (which engine or model a step uses, its
  endpoint, reasoning effort, temperature, token limits, prompt text)
  default firmly to code: they rarely need immediate effect, and their
  version history is most of their value. This is a guideline, not an
  absolute (David, 2026-11-14: *"It's a guideline, not a hard and fast must
  follow rule"*): an exception that makes sense is fine, and it is named
  with its reason in the product's `decisions.md` — Overhype.me's prompt
  tuner, for one, keeps its reviewed wording versions in the database.
- **Migrations must be idempotent and observable.**
- **Async work must show status** at two altitudes (per-item + aggregate) — see
  [`docs/ai-context/async-ui-status.md`](../../docs/ai-context/async-ui-status.md).
- **Ship the surface with the behavior** (no dead UI, no invisible backend), and
  **enforce every permission server-side.**
- Pre-launch: features ship **on-by-default, no rollout flags** (the tester
  tier's configuration switch is not one — `agent-working-rules.md`, *No
  rollout-flag gating*); **no new external vendors** without David's sign-off.

## Planning standard

For non-trivial implementation work, create or update a plan using
[`.agents/PLANS.md`](../PLANS.md). **Do not begin implementation until the plan is
approved**, in his words or by his standing approval (*Working agreement
with David*, above). A feature in **prototype phase** meets this standard
once, for its first version — a short plan, Astra's review, approval the
same two ways — and is outside it for later versions unless he asks; no version
gets a code-review loop, and after the first the only feedback that changes
it is the product owner's — after the version's scaled machine lanes have
passed, any failing one repaired by the agent first, any that would start a
paid AI run under David's paid-run rule, its $10 stop and its $100 monthly budget across every product (`uat-doc-format.md`, *Lanes*), and with one fix owed whoever finds it, Codex's automatic pass
included: a defect that stops the built feature running and producing
reasonable output (David, 2026-10-20)
([`working-modes.md`](../../docs/ai-context/working-modes.md#the-prototype-phase-per-feature-david-2026-09-26)).

**Planning (not code review).** A planning loop does not run on a pull request
(2026-09-09), and since 2026-09-18 it is not a review: two parties develop the
plan together, one of them holding it. The plan reaches you as a **file in the
checkout you are running in**, named in the instructions you are given, with the
agreed oracle alongside.

[`planning-contract.md`](../../docs/ai-context/planning-contract.md) is the whole
authority. Both parties read it, and the facts that differ by role — who holds
the plan, who may settle a purely technical tie — arrive in the **role block**
the dispatch places above it. This paragraph deliberately does not summarise it:
the summary that used to sit here outlived the rules it summarised by a full
redesign, which is what a summary of a contract does.

What is worth stating outside the contract, because it binds whoever reads this
file: **no agent approves a plan, agreement between agents is not approval, and
neither party implements the work.** Approval is David's: in words, or his
standing approval applied by the start test, which no agent's agreement
satisfies.

