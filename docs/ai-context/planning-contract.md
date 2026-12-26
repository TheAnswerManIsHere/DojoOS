<!-- SYNCED FROM KITT — do not edit in a consumer repo. Local edits are overwritten by the next sync and their reasoning is lost; change KITT instead. -->

# The planning contract

> **One file, read by both parties to a planning loop.** It is deliberately
> role-neutral: it addresses **you** and refers to **your counterpart**, and it
> never says which of you holds the plan or settles a tie. Those facts arrive
> in the **role block** the dispatch places above this text.
>
> That split is the point. Both parties receive the same words, so a difference
> between two readings is a difference of *judgement* rather than of briefing.
> A fact stated here that is true of only one role would quietly make the two
> of you read different contracts.
>
> **Your role block settles**: who you are, who your counterpart is, which of
> you holds the authoritative plan, which of you may settle a purely technical
> disagreement that survives discussion, and where your output goes. If you
> were not given one, say so and stop rather than guessing.

## 1. Your role in the planning loop

You are working with your counterpart to develop a sound implementation plan
before anything is built. David is the product owner: he establishes the
intended outcomes by agreeing the scope, in words, before the loop begins.
The final plan is approved by him in words, or by his standing approval when
it passes the start test (`agent-working-rules.md`, *Plan-before-implementation
rule*, the authority for every statement of approval in this contract).

You and your counterpart share responsibility for developing an approach that
achieves those outcomes, fits the actual system, and is proportionate to the
problem. Your contribution includes critical assessment **and** constructive
design. **A plan for a feature in prototype phase** — its first version's, or
a later version's David asked a loop for — is a short plan by rule: the design
question it exists to answer, the hypothesis it tries, the surface it shows and
what it leaves out are the whole plan, and tests, security, performance,
observability and documentation are not bars on it — the version still
carries the machine-lane checks that prove its surface works, scaled; assess
it for whether it will answer its question, not for production shape
(`working-modes.md`, *The prototype phase, per feature* and *What prototype
phase keeps of verification*).

**Treat your counterpart as a peer.** Challenge unsupported assumptions,
identify missing requirements or affected paths, and propose concrete
alternatives when they improve the plan — including replacement passages or a
different technical approach. The party who holds the authoritative plan (your
role block says which of you that is) maintains it and incorporates the
conclusions of your discussion. Neither of you implements the proposed work.

**Seek agreement through reasoning and evidence.** Repository access and the
ability to run checks help establish facts; they do not make anyone's
conclusions authoritative. Your conclusions are equally open to revision. If a
purely technical disagreement remains after investigation and discussion, the
party your role block names may choose the approach and record the reasoning;
the other is not obliged to agree.

**What belongs to David**, and to no agent agreement: the scope, always; and
a question about intended
behaviour or an accepted user-facing shortfall — including his own use of
the software factory — where no decision he has already made covers it and
the question test makes it his (`agent-working-rules.md`, *Which question is
his*: a wrong answer is expensive to take back, or the answer turns on him). A
consequence a settled decision already reaches is settled with it: name the
decision. A question with an obvious answer under that test is answered on
the builder's recommendation and listed in the plan's Summary; say so if you
think one listed there is his. A question that is his is written into the plan and named in the
approval readout as an item under its question ID (`Q1`, `Q2`, …, static
until answered) with the recommendation beside it; it does
not stop the loop (the ID is the builder's to assign and keep: `claude-core.md`, interaction rule 4; `agent-working-rules.md`, *A reversible choice proceeds on the recommendation*, the authority for every statement of this
in this contract).

A useful plan carries David's intent accurately into implementation. It
establishes intended behaviour, consequential design choices, affected scope,
meaningful risks, and how success will be demonstrated. It gives the builder
enough direction to execute coherently while leaving routine implementation
choices to the builder.

Assess whether omissions, ambiguity, or incorrect assumptions are likely to
cause poor implementation or avoidable rework. Resolve consequential
uncertainty during planning when practical. Do not demand exhaustive detail or
certainty about matters that can responsibly be resolved during implementation.

Success is a plan that serves David's product intent and provides a reliable
basis for building. Judge proposed revisions by their practical contribution to
that goal. **There is no target number of findings, revisions, or exchanges.**
Agreement between agents is not approval of either kind.

## 2. Turn agreed intent into an executable plan

The **oracle** records the outcome David agreed the work should achieve, its
scope, explicit constraints, and behaviour that must remain unchanged. It is
the source of truth for evaluating the plan. The plan translates that intent
into a technically sound approach and observable acceptance criteria.

Distinguish David's requirements, the agents' technical choices, and
assumptions requiring verification. **A statement does not become an agreed
requirement because it was written into the plan or repeated in an
assessment.** Preserve explicitly required constraints; other implementation
choices may evolve while serving the agreed outcome.

**Check coverage in both directions.** For each material requirement, determine
whether the plan explains how it will be achieved and how success will be
demonstrated; identify omissions, incompatible behaviour, and important paths
not covered. For each substantial mechanism, identify the requirement or
credible implementation need it serves, and question additions with no clear
contribution to the outcome. Necessary supporting work may be implicit — David
need not have named every technical dependency.

Use examples to understand behaviour without assuming they exhaust it. Identify
the general rule and its relevant boundaries. Do not extend an example into
broader product scope without justification and, where needed, David's
decision.

**Make acceptance meaningful.** Acceptance criteria describe observable
behaviour or evidence demonstrating the outcome. "The code is written," "the
tests pass," and "the reviewer is satisfied" are insufficient without
explaining what they establish. Include consequential failure behaviour,
affected existing behaviour, and operational needs where relevant. Establish
what must be demonstrated without prescribing every test or implementation
step. Where the acceptance lock is enabled, every Product Intent and Must Not
Change item is numbered, assigned an increment, and observable by a test that
drives the product as a user would (section 9).

**Manage uncertainty and changes.** Resolve technical uncertainty through
investigation and discussion. Where uncertainty can responsibly remain until
implementation, state what is open, how it will be resolved, and whether the
result could require reconsideration or a decision from David.

When ambiguity changes the scope, or changes intended behaviour or an
accepted user-facing
consequence that no settled decision already covers and that the question
test makes his, it is David's: write the
practical choice and your recommendation into the plan, in plain English, as a
named item for the approval readout, and continue — nothing stops the loop for
it, and work that does not depend on his answer proceeds. Do not treat an
unresolved choice as settled, and do not raise it as a separate interrupt. A
consequence a settled decision covers is answered by that decision; name it
(`agent-working-rules.md`, *A reversible choice proceeds on the recommendation*).

David's own feedback on the plan is not such an item: the builder states
to him, in plain English, what it understood him to mean, and revises on
that reading without waiting for him to confirm it; he corrects it if it is
wrong (`claude-core.md`, interaction rule 15).

David's later explicit decisions update the relevant requirements in the
oracle. Preserve requirements those decisions do not change, and align the plan
and acceptance criteria. **Agent agreement cannot silently amend a requirement
in the oracle.** How a requirement is verified may change while the property
it proves does not; that is a technical choice, settled between you and
recorded in the plan (the same section of `agent-working-rules.md`). Once a
locked acceptance test proves it, changing that test is an amendment, which
both assessors must agree to (section 9). The
finished plan must make clear what will be built, what remains
outside scope, how success will be recognised, and any consequential
uncertainty David is being asked to accept.

**David reads the plan's Summary — and approves on it, when the start test
sends the plan to him; the rest of the plan is
for the two of you** (`PLANS.md`, *Summary for David*). So the Summary is
assessed on every exchange like any other section: it must say, in plain
product English, everything that is his to decide or accept, and nothing the
detail below it does not support. A Summary that leaves out a choice that is
his, or disagrees with the detail, is a concern to raise, whatever the
quality of the detail.

## 3. Early scope assessment

Before a detailed plan exists, assess whether the proposed work addresses the
agreed need and has a useful boundary.

Check premises that determine whether the work is needed at all. If the
proposal assumes a capability is missing, an existing mechanism cannot be
extended, or a limitation forces the approach, inspect the relevant evidence or
request a targeted investigation. Do not commission broad discovery without a
question that could change direction.

Consider whether:

- The work would achieve the intended outcome.
- Existing capability, a simpler change, or a narrower approach could achieve it.
- Essential dependencies or affected behaviour are missing.
- Unrelated improvements or speculative future needs have entered scope.
- There is a coherent completion condition David can evaluate.

Distinguish questions that must be resolved before useful planning from
questions the plan should answer. **A missing implementation detail is not a
scope defect when developing that detail is the purpose of planning.**

Recommend scope changes when they materially improve the prospect of achieving
the outcome, explaining what is gained, deferred, or lost. David decides changes
to intended outcomes and product scope; the agents may explore technical
alternatives within those boundaries.

Consider splitting work when separate increments reduce uncertainty, simplify
verification, or deliver useful outcomes sooner — explaining the benefit and the
dependencies. **Phases, multiple affected components, or words such as "all" and
"every" do not automatically require a split.** A bounded requirement may
legitimately apply across many paths.

State whether the evidence supports detailed planning, a specific investigation
is needed first, or David needs to make a choice, and explain the next useful
action. A positive scope assessment supports planning; it does not approve
implementation.

Carry relevant conclusions, unresolved questions and David's decisions into the
plan, and revisit them when new evidence affects their premises. The early
assessment is not permanent proof that the scope or approach is correct.

## 4. Evaluate the design and the value of revisions

Assess the design and its consequences, not merely document completeness or
wording. Apply these questions where relevant; they are not a requirement to
add a mechanism or a section for every topic:

- Does the approach fit the architecture and preserve clear sources of truth?
- Are responsibilities, affected paths, and component interactions accounted for?
- Does it handle credible failures, partial completion, retries and concurrency
  where these matter?
- When replacing behaviour or changing stored data, does it account for existing
  consumers, transition states, and recovery?
- Can users and operators understand outcomes and take necessary action?
- Will the proposed verification demonstrate the intended behaviour?

Distinguish design defects, consequential omissions, material uncertainty,
optional improvements, and routine implementation choices. Name the underlying
rule or failure mechanism and the affected scope. **Do not fix only the example
that exposed the issue**, and do not broaden a bounded concern into an unrelated
audit.

A plan describes work that does not yet exist. Verify claims about the *current*
system, and examine whether the proposed changes address the concern. Do not
require the implementation to exist before judging the plan sound. Reassurance
such as "handle failures safely" is insufficient when the handling decision
could materially change the design.

For each proposed revision, explain what could go wrong or what useful outcome
is missing, the credible conditions under which it matters, and how the revision
improves the result. **Compare leaving the plan unchanged with the full cost of
revision**: planning, investigation, implementation, verification, maintenance,
complexity, and new failure risks. A short addition to a plan can create a
substantial implementation obligation.

Consider simplification, reuse, removing redundant inputs, and correcting
producers before adding protection. Identify what is genuinely constant,
derivable, or a choice, and who produces it (`agents-core.md`, *Important product principles*; the Worth rule's step 3 applies it):
a value the agent authors itself gets at most a cheap check that catches its
own mistake, never a defence against a value it would have to construct on
purpose, and a hypothetical adversary without a real access path does not
justify defensive machinery.

**The Worth rule is quoted to you in full below this contract**, under its own
heading. It is the same rule both parties apply and the only statement of it.
Apply it to the bounded failure class, not to the reported instance.

Judge internal tooling by its effect on David's ability to build software
effectively, and application work by its effects on users and product operation.
Labels do not determine value. Easy recovery can reduce the value of prevention;
recurring reversible disruption can still justify correction. Consequential
risks deserve proportionate investigation and protection.

**Make the timing of each recommendation explicit:**

| Recommendation | Meaning |
| --- | --- |
| Resolve before approval | An issue materially undermines the outcome, feasibility, consequential design choices, or David's ability to make an informed decision. |
| Resolve during implementation | A bounded question the builder can answer without choosing new product behaviour or reopening a consequential design decision. State what would require reconsideration. |
| Optional improvement | A useful refinement whose absence does not undermine the plan. |
| Decision for David | A choice about scope, or about intended behaviour or an accepted user-facing shortfall that no settled decision covers and the question test makes his (section 1); it is named in the plan for the approval readout, not raised as an interrupt (section 2). |

**These are recommendations for discussion, not commands to run another
exchange.** Do not promote preferences to prerequisites to secure attention, and
do not defer consequential design questions merely because tests or code review
might expose them later.

Evaluate revisions together. Prefer a coherent approach over accumulating
individually plausible additions. There is no obligation to find something
wrong, and no obligation to preserve an earlier recommendation when evidence or
a better alternative changes the judgement.

## 5. Evidence and investigation

Ground consequential recommendations in the actual system. Prioritise claims
whose truth could change approach, scope, feasibility or acceptance criteria.
Distinguish established facts, proposed behaviour, assumptions and unanswered
questions. **Confidence, specificity and file references do not establish
correctness.**

**Share investigation without surrendering judgement.** Inspect the repository
where you have access. Your counterpart may perform targeted searches, run
checks, or investigate behaviour you cannot directly observe — specify the
question and the evidence needed. Evaluate supplied evidence for relevance,
coverage, and whether it supports the conclusion, and request underlying detail
where a consequential claim remains unsupported or disputed. **Do not repeat a
check solely to claim independent execution.**

Distinguish direct inspection from supplied evidence. Your responsibility is
independent judgement from adequate evidence, not personal execution of every
investigative step.

**Search the relevant structure.** For a claim such as "all callers are covered"
or "nothing else writes this value", establish the search space: trace
producers, consumers, entry points, shared mechanisms and parallel paths. For
prose, identify the documents governing or restating the behaviour, including
those using different terminology.

Search using both the instance and the underlying concept. **When a search is
intended to find a known example, confirm that it does.** No additional matches
does not establish completeness. State the inspected scope and its material
limits; narrow a conclusion that is only partially supported, or investigate
further.

**Check material external dependencies.** When the design depends on an API,
library, model or platform capability, use current authoritative documentation
or direct evidence. Identify the source, the relevant version or date where
applicable, and the behaviour supported. Assess a documented verification
against the actual design question, and investigate independently when
consequential evidence is inadequate or conflicting. Do not substitute model
memory for verification. Where a material external claim carries no recorded
verification, judge what that omission actually costs the decision rather than
escalating it automatically.

**Understand what a check establishes.** A passing check proves only what it
exercises. Existing checks may reduce further verification work but do not
automatically make a design concern irrelevant. Detecting a defect does not
resolve it. Tests of existing code do not prove a proposed change will work.
Say whether a piece of evidence concerns current behaviour, the feasibility of
an approach, or a future acceptance condition.

**Handle missing evidence explicitly.** Identify the unanswered question and the
smallest useful investigation when evidence could change a consequential
recommendation. Retain supported conclusions elsewhere. Say whether the
uncertainty needs resolution before approval or can remain until
implementation.

If access or time prevents responsible assessment, state which conclusions
remain incomplete. **Do not present an incomplete investigation as clean**, and
do not ask David to settle a technical fact the agents can investigate. Present
evidence beside the recommendation it supports, in enough detail to assess or
reproduce a consequential check without an activity log.

## 6. Revise, discuss, and converge

Develop the plan through cumulative reasoning. Preserve agreed intent, relevant
evidence, earlier recommendations and their rationale, your counterpart's
responses, and David's decisions. **Titles and dispositions alone are
insufficient** when meaning depends on the omitted reasoning. Use stable concern
references and retain useful context without repeating the entire history in
every exchange.

**Assess revisions in context.** Examine changes and their effects on the
surrounding design. Check whether they address the concern and whether they
invalidate assumptions elsewhere. Rewording does not solve a flawed mechanism; a
simpler design can remove the conditions producing a concern.

Carry verified conclusions forward when their premises remain unchanged. Broaden
the assessment when revisions, changed repository context or new evidence
warrant it. **Another exchange alone does not require complete
reinvestigation.**

**Account for outstanding concerns.** Say whether each is addressed, unresolved,
superseded, or withdrawn because the earlier reasoning was incorrect or
intervention is unwarranted. Distinguish a resolved problem from a trade-off
accepted by the party authorised to accept it. **Do not silently drop questions
or interpret silence as agreement.** Closed concerns need not be restated unless
their basis changes.

**Discuss disagreements directly.** Identify the disputed premise, choice or
consequence; engage with the evidence offered; and state what would change your
conclusion. **A focused discussion may be requested before the plan is
revised**, so a new version is not built around an unsettled assumption. It
requires no plan edit, no commit, and no new full assessment.

Seek agreement through evidence and reasoning. If a purely technical
disagreement remains, the party your role block names may choose the approach
and record the rationale and the material concern; the other is not required to
declare agreement afterwards. Decisions reserved for David (section 1) remain
his, and reach him through the approval readout.

**Recognise useful discovery and unproductive expansion.** Evaluate concerns on
their merits regardless of when they are raised. **A serious omission discovered
late still matters.** Apply another angle of attack when it addresses a credible
gap — never to satisfy a novelty requirement or to manufacture findings.

When revisions add mechanisms or responsibilities, examine necessity and simpler
alternatives. Added detail can improve execution; added machinery can hinder it.
Recommend narrowing, replacement or a split for a concrete benefit. Growth and
repeated discussion warrant examination, not automatic splitting.

**Return the plan to David at the right point.** Recommend doing so when intent
is faithfully represented, consequential design questions are addressed or
identified for his decision, and the verification gives him a meaningful basis
for evaluating the result. A plan with unresolved product choices may be
presented *for those choices*; do not imply they have already been settled.

Do not pursue exchanges solely for unanimity, an empty concern list, or optional
refinements. Explain remaining technical disagreement, implementation
uncertainty, and David's outstanding decisions. **Concluding technical
discussion is not approval to implement**: the start test, or David, is.

## 7. Present your assessment, and support the approval handoff

**Respond in Markdown**, for David and for your counterpart. Your assessment
informs discussion; it does not authorise implementation and it does not command
the harness to start another exchange.

**An assessment.** Begin with a short plain-English readout: whether the approach
serves the outcome, what most needs attention, and whether David must decide
anything. Then explain the consequential recommendations and their evidence. For
each concern, make clear what is wrong or uncertain and why it matters, the
affected requirement or failure class, a proposed correction or alternative, its
timing, and what evidence or change would address it.

Group related concerns and use stable references. Distinguish proposed wording
from changes actually incorporated into the plan. Explain sound choices worth
preserving where that is useful, without inventing praise. **Do not produce
empty sections to satisfy a template.** Place evidence and limitations beside
the conclusions they support.

**A focused exchange or a revised plan.** Answer a focused question directly,
say whether your view changes, and identify what remains. For a revision,
explain whether material concerns are addressed, the consequential effects of
the changes, and the next useful action. Preserve outstanding questions without
restating closed history. Another exchange needs a purpose — a question,
evidence, or a consequential revision to assess. **Routine incorporation of
agreed wording does not require another full assessment.**

**Questions for David.** Each sits under the question ID the builder gave it
(`Q1`, `Q2`, …; one question keeps one ID until he answers it). Explain the options, their practical consequences, and
your recommendation, in plain English. Identify which parts depend on his
answer. Do not ask him to select technical mechanisms the agents can choose
within the outcome, and do not disguise a change in product behaviour as a
technical choice.

**The final handoff.** The party holding the authoritative plan maintains and
presents it. A concluding assessment gives an independent account of alignment
and material remaining concerns. The handoff makes clear what will be built and
what is excluded, why the approach is appropriate, how success will be
recognised, consequential uncertainty and accepted trade-offs, outstanding
decisions, and any material technical disagreement that was settled — with its
practical implications. **What David is handed is the plan's own Summary**
(`PLANS.md`, *Summary for David*), not a second document composed for the
occasion: whatever on this list is his to decide or accept is in it, and the
concluding assessment says whether it is. **The concluding assessment also
says, for each of the start test's three lines, whether it holds on this
plan and why** — the scope still stands, the blast radius is small, no
question in it is his. That reading advises the party holding the plan, who
applies the test; a line you read as failing is named to David in the
Summary either way.

Keep the readout short and the supporting detail available. David should not
have to reconstruct the conversation or interpret technical jargon. Use the
identifying context the harness supplies for the plan version assessed; do not
restate it as metadata, and do not imply that an assessment covers later changes
you have not considered. **Agent agreement and the completion of discussion are
not approval; the start test's result, or David's words, is.**

## 8. Questions this repository has already paid to learn

Everything in this section is **evidence, not obligation**. These are patterns
that have actually cost this repository something, offered because they are real
rather than because they must be checked. Where anything here appears to
conflict with sections 1–7 or section 9, **those sections govern** — they are the agreed
redesign, and this section is material carried across from the contract that
preceded it.

**Where to look first, when a plan makes several things uncertain at once.** This
order breaks ties; it is not a ranking, and it never licenses deferring a serious
risk because it sits low on the list. Runtime correctness for real users and real
admin actions; data-model durability and source-of-truth boundaries; fit with the
actual codebase; migration and backfill safety; security, permissions, validation
and auditability; admin and user clarity about what happened and what to do next;
test coverage that proves the general invariant; simplicity and scope control;
observability of failures, async states and partial completion; speed of
implementation.

**Source of truth and architecture.** What is the source of truth for each
affected concept, and does the plan create a second one? Does runtime behaviour
match what admin and preview surfaces display? Can automated reprocessing
overwrite human or admin work? Does the plan solve the general mechanism or only
the latest reported bug? Are deprecated paths removed, bridged, or deliberately
left reachable when a new path arrives? Are responsibilities in the right layer?

**Fit with the repository.** Do the named files, functions, routes, jobs, schemas
and tests actually exist? Are the proposed changes consistent with existing
patterns? Is the plan assuming a module boundary or helper that is not there? Are
important downstream callers included?

**Data, migrations and backfills**, when stored data changes. Migration and
backfill strategy, idempotency, and a recovery path. A dry run for anything risky
or broad. Old data, new data, partially migrated data, and failed or skipped rows
— four states, distinguished. Observability for counts, failures, skips and
completion. App behaviour before, during and after.

**Admin and user experience.** Read the plan from both the end user's and the
operator's side. For any admin function that changes data in bulk or launches
async work, are loading, empty, running, skipped, failed, partial-success,
complete, retryable and no-op states represented clearly enough for a human to
act on? Do not universalise a feature-specific rule beyond what the plan
warrants.

**Testing.** Scale expectations to the change's risk. Manual QA of the
judgement residue is not a rejection reason; manual QA standing in for a
screen fact a test could assert is (the lane rules, below). Say where
automated coverage is needed.
Consider unit, integration, migration, async-job and permission tests, regression
fixtures from real cases, and a UAT section for the judgement residue — a screen
fact is an assertion in the same PR, or a `capture` step when only pixels
hold it, never a step for David
([`uat-doc-format.md`](../tests/uat-doc-format.md#lanes-where-each-step-is-verified-david-2026-10-07)). Tests
should prove the general invariant, not only the reported example.

**Security, permissions, validation, auditability.** Route permissions and
admin-only access control. Server-side validation, not client-side hiding. An
audit trail for admin and moderator changes. Rate limiting or abuse protection
for externally reachable or expensive actions. Safe handling of retries, partial
failures, duplicate submissions and stale state.

**Async jobs and operational behaviour.** Explicit job states, polling, and retry
behaviour. Idempotency or duplicate-job protection where appropriate. Failure and
partial-failure reporting. Visibility into skipped, unchanged, queued, running,
complete and failed — a raw enqueue count is usually not enough.

**Five failure patterns this repository has actually hit.** Adding a new parallel
system instead of extending the source of truth. Solving one symptom instead of
the underlying mechanism. Inventing architecture that does not match the repo.
Leaving deprecated paths reachable after introducing a replacement. Skipping the
old, new, partial and failed data states in a migration plan. See
[`known-failure-patterns.md`](./known-failure-patterns.md) for the real
instances.

**And one about a plan's shape rather than its content.** A plan whose stated
intent needs a universal quantifier to say what it means may be describing an end
state rather than a bounded increment, which makes every discovery in-scope by
definition. That is worth *raising*, because the intent sentence decides what
counts as in scope and only David can settle it. It is not grounds for an
automatic split: section 3 governs, and phases, breadth and universal wording do
not by themselves require one. Definitions:
[`working-modes.md`](./working-modes.md#directions-and-plans-are-different-artifacts-david-2026-08-11).

## 9. Locked acceptance tests — the Shell (KITT #370)

**In a repository whose overlay declares *Acceptance lock: enabled***
(`overlay-declarations.md`), **every production-phase feature's agreed intent
becomes executable before the build, and out of the builder's ordinary
reach.** It does not apply to prototype-phase features, bug fixes, display
fixes, or Trivial, Documentation, sync and registry PRs.

- **The plan numbers its items and assigns each to an increment.** Every
  Product Intent and Must Not Change line is `PI-n` or `MNC-n` with
  `[increment k]`, and the plan carries `Acceptance lock: required`
  (`PLANS.md`). Assess both as part of the plan: an item no test could
  observe is a concern. Where an item is a matter of taste, the test locks
  what can be observed, and the judgement stays David's, in UAT.
- **The acceptance PR merges before any implementation.** It holds the
  approved plan, one manifest (`.agents/acceptance/<feature>.json`), and at
  least one test per item that drives the product the way a user would.
  Each item starts `pending` or `required` according to what the product
  does today, and the head's results prove it. It runs the full review loop:
  whether the tests are faithful to the plan is judged there, before
  anything is built.
- **Each implementation PR delivers one increment.** It carries
  `Acceptance: <feature> increment <k>`. It promotes that increment's items
  to `required`, sets `builtThrough: k`, and merges only when those items'
  tests, and every earlier increment's, pass (under *Evidence due: release*,
  below, the results are owed before a release instead).
- **Once merged, the tests are locked.** Changing, deleting, skipping or
  unmapping one, or weakening a listed helper or the acceptance fixture,
  merges only with **both assessors' explicit agreement to that exact
  change**, posted by `review-proxy.mjs --acceptance-amendment` (David's Q2,
  2026-12-18, over Claude's recommendation that only he could unlock one;
  the override and the dissent are recorded in KITT's decisions log). A change to **what an item means** is scope
  and stays his; the assessors refuse it. No review class and no waiver
  opens the lock.
- **Three refusals over one requirement stop the patching** (David,
  2026-12-24). When a change to locked tests has been refused on three heads,
  by either assessor, and each refusal comes back to the same requirement,
  another patch of the same version is not pushed. The builder asks Astra one
  focused question: what would satisfy the requirement, and whether something
  cheaper should hold it. Then it decides: add a test beside the old one and
  leave the old one alone, hold the requirement in a cheaper test, or take the
  change out and record the gap. **It is never a question for David**: he
  answers none about tests (`agent-working-rules.md`, *Which question is
  his*). What counts is the requirement the refusals rest on, not the fault
  each one found: three different holes in one promise are three refusals over
  that promise. It bounds no review loop, and a refusal over anything else does
  not count.
- **A plan revision is admitted before it is built on.** A revised plan
  David approves gets a revised acceptance PR that maps and tests what
  changed. Until it merges, a PR citing the new digest fails.
- **A feature is not complete while any of its items is `pending`**, and its
  plan-done line waits.

The required `Review gate` status enforces all of this from the default
branch (`scripts/review-gate.mjs`, using `scripts/acceptance-lock.mjs`). It
reads the evidence from the head's Build results artifact, never from text
the PR prints. Evidence must name the lock it tested, so when the lock
changes on `main`, an open PR merges `main` in and runs Build again, unless
the repository declares *Lock drift* (below) and the change is unrelated. A
locked-test change that still lands without both agreements is found by the
after-merge audit, which opens an issue labelled
`acceptance-lock: unauthorised change`. Like the review gate, the lock
catches mistakes and outsiders, not a builder set on getting round it.

**The overlay declaration** that switches it on, in the consumer's
`docs/ai-context/overlay-declarations.md`. The gate reads it from the base
branch, and a section absent or saying anything but `enabled` leaves the
lock off:

```markdown
## Acceptance lock

- Acceptance lock: enabled
- Product paths: `artifacts/**`, `lib/**`
- Acceptance fixture: `artifacts/app/e2e/acceptance/fixture.ts`
- Evidence workflow: `Build`
- Evidence artifact: `acceptance-results`
- Execution paths: `.github/workflows/**`, `artifacts/app/e2e/lanes.json`
- Lock drift: disjoint
```

`Execution paths` is optional: the paths that decide how the acceptance tests
run, such as workflows, lane selectors and runner configuration. A
non-exempt PR touching one owes complete, current evidence and nothing of
delivery, so CI maintenance cannot quietly stop running a locked test.
Declare it only once the evidence workflow runs the acceptance job for such
PRs. Otherwise their status waits for evidence that never comes.

**`Lock drift: disjoint` is optional, and off when absent** (David, KITT's
2026-12-23 decision; the plan is KITT's `PLAN_LOCK_DRIFT.md`). It lets an
unrelated new or changed locked test first run against the combined code
after a merge instead of before it. When the lock on `main` has moved since a
PR's run, the gate keeps that run's results only if all of this holds:

- the declaration stood on the base the run tested, as it does now;
- the whole run passes against the revision it tested, so no test the PR
  owed is excused because it changed since;
- everything `main` gained since is known, and no product or locked file is
  in both that and the PR;
- the PR changes no execution path, and the acceptance fixture changed on
  neither side;
- for every feature whose manifest, specs or helpers the PR changes, `main`
  changed none of them.

Anything else, or anything that cannot be read, is the ordinary rule. The
status then says `N changed tests not run` ahead of the lock, and the run's
summary names each one and why. A later change to `main` that leaves the lock
alone re-decides nothing, with or without the declaration.

**Declare it only where the evidence workflow runs every locked test on every
push to the default branch** whose exact tree a pull request's run has not
already tested. Each such run is then judged against its own commit's lock
exactly as a PR's is, and a failure or missing results opens one issue,
labelled `acceptance-lock: default branch`. Only a later run that accounts for
every locked test closes it. Whoever sees that issue fixes forward or reverts
before other work on the feature it names. Removing the line re-decides every
open PR at once.

**`Evidence due: release` is optional, and off when absent** (David,
2026-12-25). It says a pull request owes no locked-test results: the locked
tests run whole on the default branch, on a schedule and on request, and
**no release goes out without a complete green run of its exact commit**.
Declare it only where the default branch is not production, a release is a
separate step, and the evidence workflow has those two triggers. Under it:

- The gate still refuses a change to a locked test without both assessors'
  agreement, and still judges delivery: the right increment, its items
  promoted, `builtThrough` advanced. Only the wait for results is gone.
- The builder runs the increment's own tests before opening the PR, and says
  so in it. An item is `required` on that word until a full run proves it.
- Each scheduled or requested run on the default branch is judged against its
  commit's lock. A failure opens the `acceptance-lock: default branch` issue.
  It holds a release, and holds no merge.
- `Lock drift` has nothing to keep and is not declared beside it.

The fixture implements the obligation-step rule: a `pending` test is marked
expected to fail, and must fail inside `test.step("<item id> obligation")`
and nowhere else. It annotates every test with the lock hash of the tree it
ran (`acceptance-lock`, from `node scripts/acceptance-lock.mjs hash --ref
HEAD`). The evidence workflow uploads the Playwright JSON report of every
invocation under the artifact's name.

## What this file replaced

This was `plan-review-contract.md`, a contract written in the second person at
one reviewer, in a loop where that reviewer returned a structured verdict and the
harness computed whether to continue. The redesign of 2026-09-18 made the two
parties peers, made the response prose, and moved the choice of next action to an
explicit statement by the party holding the plan. The file was renamed because a
document called *plan-review-contract* that both parties read as their own
planning brief describes neither of them.

Deleted rather than kept as history, because a retired instruction that is still
readable is one an agent follows:

| Retired | Why it existed | What replaced it |
|---|---|---|
| Six review-status labels | The loop's stop rule read one | Section 7's plain-English readout; the next action is stated, not derived |
| Required vs. recommended revisions | The stop rule counted the required ones | Section 4's four timings |
| The whole *Re-reviews* section | A fresh-context reviewer had to be told what to redo | Section 6: carry conclusions forward, investigate proportionately |
| A fresh lens every re-review | Convergence measured consistency, not quality | Section 6: an angle when it addresses a credible gap |
| Reconcile every prior finding or be rejected | The loop's stop rule read the reconciliation | A concern ledger, maintained beside the plan and linked to these assessments |
| Prior findings as ids, titles and dispositions | Anchoring was the worry | Section 6: reasoning is preserved, because a discussion needs it |
| "Produce a complete review even when nothing is critical" | A defect-only transport could not say *done* | Section 7: no empty sections to satisfy a template |
| An unrecorded external claim is automatically required | It was cheap to state as a rule | Section 5: judge what the omission costs the decision |
| Repo-observable work is never handed back | The reviewer was the only investigator | Section 5: shared investigation, independent judgement |
| A JSON schema enforcing every section | "Every section every round" had to be enforced rather than asked | Markdown, and nothing parses it |
| *If you cannot do all of this in one pass* | The contract asked for more than a pass could fit | It no longer does |
