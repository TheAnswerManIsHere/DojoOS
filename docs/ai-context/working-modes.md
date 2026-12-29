<!-- SYNCED FROM KITT — do not edit in a consumer repo. Local edits are overwritten by the next sync and their reasoning is lost; change KITT instead. -->

# Working Modes: feature (default) vs. bugfix

> The canonical, cross-agent statement of the two workflows David uses. **The
> ceremony in force is always visible — announced or declared, never silent**
> (see *How each agent enters / exits a mode* below). This applies to Codex,
> Claude, and any agent. (Claude Code layers extra ceremony on top per
> [`CLAUDE.md`](../../CLAUDE.md) and its `/bugfix` skill; the *distinction* below
> is the shared truth.)

There are two modes. The default is **feature mode**. **Bugfix mode** fixes a
bug without the planning ceremony — it drops the plan and the plan-review
loop, **not** the verification, and it tiers its remaining ceremony to what
the fix actually turns out to touch. How a request enters it — routed by
shape (Claude) or declared in the prompt (Codex) — is *How each agent
enters / exits a mode* below. A feature David has declared prototype phase
enters neither mode: it goes to the `prototype` skill, whose first version
still runs feature mode's planning step (step 2, below)
([*The prototype phase, per feature*](#the-prototype-phase-per-feature-david-2026-09-26)).
Nor does a display fix David asked for — a change to how one screen looks or
reads that passes the test in
[*The display fix*](#two-classes-outside-the-review-loop-trivial-and-documentation-david-2026-09-25):
the builder writes it and it merges as Trivial.

## Feature mode (default)

The full workflow for building or changing product functionality. In this mode:

1. **Inspect the repo first** (read the relevant `docs/ai-context/*`).
2. **Agree the scope with David, plan before implementing, and build only
   on an approved plan** — approved by his words, or by his standing approval
   of a plan that passes the start test (David, 2026-12-18): see the
   plan-before-implementation rule in
   [`agent-working-rules.md`](./agent-working-rules.md#plan-before-implementation-rule), the only statement of that test, and the template in
   [`../../.agents/PLANS.md`](../../.agents/PLANS.md). Do not start the build on an
   unapproved non-trivial plan. **Where the overlay enables the acceptance
   lock, a production-phase plan's items become locked user-driving tests in
   an acceptance PR that merges before the build**, and each implementation
   PR delivers one increment of them
   ([`planning-contract.md`](./planning-contract.md), section 9). **A feature David has declared in prototype
   phase** (*The prototype phase, per feature*, below) keeps this step for its
   **first version** — a short plan, Astra's review, approval the same two ways — and drops
   it for every later version unless he asks for the loop in words; of steps
   3 to 5 it keeps the usable surface and the machine-lane checks that prove
   it works, scaled to a prototype (*What prototype phase keeps of
   verification*, below); no doc updates as a bar, and a PR only in the
   regime that opens one (David, 2026-09-28 and 2026-10-10).
3. **Build it fully, end to end** (backend + the UI surface to exercise it + tests
   + any doc updates).
4. **Tests prove the general invariant**, not just the reported example.
5. **Open a PR** for review.

Any "let's build / add / change X", a behavior change, or a **database**
schema change is feature mode — **not** gated on product consequence: a
non-trivial database schema change of any kind (see *Tier C* below) needs a
plan and David's own approval before anything runs — a migration fails the
start test's second line, so the standing approval never covers one. A database schema change is
feature mode by default; it stays out of the full plan only if it's genuinely
trivial, in which case it runs migration ceremony directly per Tier C — or if
it belongs to a prototype-phase feature, whose first version's short plan
covers it and whose later versions have none, and whose database is its own
under the branch regime (*The prototype phase, per feature*, below). (This
is the *database* schema — migrations and table structure — not **generated
API-validation schemas**, which have their own explicit Tier B routing; see
*Tier C* below. A repo that generates such schemas names them in its overlay.)

### Feature-mode ceremony scales to blast radius, not to phrasing (David, 2026-08-05)

**The trigger for feature mode is a phrase ("let's build X"). The amount of
ceremony it earns is decided by the artifact, not the phrase.** Getting this
backwards is what produced PR #333: a request to build a `/status` skill —
two markdown files — went through the full plan + convergence loop and reached
**six review rounds and a 660-line plan** before anyone asked whether the
ceremony fit the thing being built.

The deciding question: **if this goes subtly wrong, will code review or
David's product-testing catch it before it does damage?** Where the answer is
"immediately and obviously," heavy ceremony buys nothing and actively costs —
every round of adversarial review on a low-risk artifact generates new surface
to review.

**What this table selects is planning ceremony and review depth. It does not
select how long a review loop runs** — that is the builder's judgement
under the write-gate and the ship gate, whatever the row (the two-review
limit is retired, below) — **and what is downstream of a change is asked of
the change, by its consequences and recoverability, rather than read off its
row or directory**, so a change to a skill, contract or script governing
approvals, publication, credentials or destructive operations is weighed on
that wherever it appears in this table.

| Artifact class | Planning ceremony and review depth | Why |
| --- | --- | --- |
| **Transient, single-use process docs** — handoff docs, one-off run notes, legacy TEST_RUN checklists (the TEST_RUN file itself is retired as of 2026-08-15 — new PRs carry a *Post-merge verification* PR-body section reviewed with the diff, per [`test-run-contract.md`](../tests/test-run-contract.md); this row still governs the legacy files while they run out), anything deleted after one execution | **No plan document. No plan-review loop.** Review *depth* is the docs-only light bar in [`code-review.md`](../engineering/code-review.md). How long iteration runs is **not** this row's to say — that is the ship gate's, by judgement (the two-review limit is retired, below), and this column used to claim "one triage and the loop ends there — no re-request", which let a commit merge that no review had read. | Blast radius near zero (rated ≈ 1 on the 1–100 criticality scale retired 2026-08-20; David, 2026-08-08) — **conditional on the TEST_RUN read-only contract** ([`test-run-contract.md`](../tests/test-run-contract.md)): these docs may not instruct suite re-runs or live-state mutations, which is exactly what keeps their worst case at "one confused run by one person, immediately self-catching." A finding that a doc *breaks* that contract — an instruction that could touch live state — is a glaring issue and is worth writing for. A P1 badge on anything else describes the finding's internal severity, not this artifact's blast radius. |
| **Agent-facing markdown** — skills, `docs/ai-context/`, `docs/engineering/`, contracts, prompts | **No plan document, no plan-review loop** — write the real file and ship it. **Its review is the Documentation class** (below, *Two classes outside the review loop*) unless it is one of the changes that class does not cover, listed there. Iteration is bounded by the ship gate and the builder's judgement, not by this row or by any count (the two-review limit is retired, below); a change to a contract or prompt in this class that governs approvals, publication, credentials or destructive operations is weighed on its consequence and recoverability for the tier it earns. | Self-catching: it's wrong the first time someone runs it, and a fix is one commit. Nothing is irreversible. |
| **Product code** in **production phase** — a feature David has declared prototype phase gets this row's plan, review and approval for its first version (and for a later one only when David asks in words), and none of the row's bars after it (*The prototype phase, per feature*, below); a display fix David asked for gets none of this row (*The display fix*, below) | Today's full feature ceremony — plan, review, approval. (Its loop ends by judgement under the ship gate — never at a count, and never "to convergence", a name this repo retired.) | Codex's review is a real net, but a subtly wrong behavior can reach users. |
| **Migrations, backfills, auth, payments, and any subsystem the overlay marks sensitive** | Full ceremony **plus** the relevant specialist review — in production phase; a prototype-phase feature that touches one of these is still in prototype phase, and the second regime (*The prototype phase, per feature*, below) is what keeps it off production's process and data. | Often irreversible, and a subtly-wrong result isn't visible until the damage is done. |

**The specialist-review row names migrations, backfills, auth and payments,
and stops there** (David, 2026-09-28). Permissions, security headers, the
async job queue, generated API-validation schemas and dev-infra are Q1
triggers — a bug fix there is Tier B — but feature work on them gets the
ordinary product-code ceremony unless a product's overlay marks the specific
subsystem sensitive. The question was raised on Overhype #625, when a
consumer overlay that had promoted them all was cut back to its pre-cutover
routing; he kept the list as it is.

For the floor tier, say so in the PR body's *What & why* ("transient checklist,
deleted after one run"), so the reviewer and any later reader can calibrate from
the same line. **It says what the artifact is, never how many reviews it
gets** — that line used to promise "findings triaged once, no re-review", which
is a commitment to the reviewer that a changed head would go unread.
Review *depth* on any docs-only PR still in the standard loop is governed by
[`code-review.md`](../engineering/code-review.md#documentation-only-prs-get-a-light-review-david-2026-08-08),
which is that rule's only statement — most docs-only PRs are the
Documentation class instead (below, *Two classes outside the review loop*), and the review request states its bar
explicitly. Depth is what a reviewer *raises*; what is worth writing for once
raised is the Worth rule ([`review-judgment.md`](review-judgment.md)), and no
tier or artifact class predetermines that answer.

**A plan document is for work whose *approach* could be wrong in a way David
can't see from the result.** A skill file's approach is legible from the file
itself, so the file *is* the plan — write it and review the real artifact
rather than reviewing a description of it.

**When the class is genuinely unclear, take the lighter one on the
recommendation and say so** — the one-line announcement at intake is David's
veto surface (David, 2026-10-21; until then this was one numbered question).
Do not default to the heavier path "to be safe":
this failure mode has a real cost and it is the one that has actually happened.
(The display fix's test is the one exception, and says why: *The display
fix*, below.)

### Directions and plans are different artifacts (David, 2026-08-11)

The ceremony table above answers *how much* review an artifact earns. This
answers **what the artifact is** — and getting it wrong is what let PR #404's
plan grow from 877 to roughly 1,370 lines **during its own review**, across
three rounds that ran 24 → 14 → 21 findings.

- A **direction** states an end state: "one screen governs everything an
  account may do." It is **totalising by nature** — that is its job — and it
  carries the product decisions that constrain every increment beneath it. It
  lives with the other shared context docs in `docs/ai-context/`, is reviewed
  for soundness **without being iterated on the way a plan is**, and is updated
  as later discoveries land. **"Reviewed once" meant not looping on an end
  state; it never meant a corrected direction escapes review.** If that review
  finds a soundness defect and the direction is changed, the changed head is
  reviewed like any other — the write-gate's no-unreviewed-commit invariant
  applies here as everywhere, and no count bounds its loop (the two-review limit is retired,
  [below](#the-two-review-limit-on-autonomous-iteration-david-2026-09-19));
  what is downstream is still asked of the change by its consequence and
  recoverability, weighing a change to machinery governing approvals,
  publication, credentials or destructive operations on what that change
  does. (This read "the two-review limit … applies here as
  everywhere" until 2026-09-23 — the limit called universal, forty lines below
  the table row that puts product code outside it — and its first replacement
  then exempted that machinery as a category, #148.) (Codex, #140 round 2,
  finding the third one-pass path.)
- A **plan** builds **one bounded increment** toward a direction and **cites
  the direction it serves**. Its intent sentence says what *this increment*
  makes true — never what the end state is.
- **The plan-review loop only ever runs on an increment, never on a
  direction.** A direction has no implementation to be wrong about, so
  adversarial review of one produces specification rather than correction.
  **This does not exclude round 0**, the scope gate's second opinion (David,
  2026-09-09): round 0 reviews *this increment's agreed scope* before its plan
  is written, which is the increment's own oracle rather than the standing
  direction — so it is inside this rule, not an exception to it. Reading the
  sentence as "never before a plan exists" would skip the loop's cheapest
  round, which is the one that catches building the wrong thing at all.
  (This is about the plan
  loop specifically — it says nothing about code-review loops on implementation
  PRs, feature or bugfix, which keep running exactly as described elsewhere in
  this doc and in the `bugfix` skill.)

**Why the split is load-bearing.** PR #404's Product Intent was David's own
totalising sentence — "any and all permissions… exclusively… one source of
truth." Stated as the intent of a *single plan*, a universal quantifier makes
every subsequent discovery in-scope **by definition**. When review surfaced
the per-user override contradiction, the intent said it belonged. When it
surfaced engine access, the intent said that belonged too. The document had no
way to say "true, and *next*" — only "true, so *in*." The intent was not
wrong; it was a direction wearing a plan's clothes.

**A discovery has three destinations, not two: in-scope, rejected, and next
plan.** The third one is what was missing. The scope that broke PR #404 came
from genuine discoveries the pre-plan sweep and the review loop are *designed*
to surface — they did not exist at intake to be decomposed away, so
"decompose harder up front" would not have helped. Somewhere to put a
mid-flight discovery would have.

Worth stating plainly, because it decides what to fix and what to leave alone:
across all 59 findings in that loop, **not one overturned a decision from the
pre-plan conversation.** Union semantics, the two rails, the bootstrap
carve-out, preview-drops-to-registered — all held under adversarial review.
The front of the process worked. The artifact fed to it contained three
projects.

**A direction that duplicates or contradicts an existing canonical doc is not
a new artifact — it's a routing bug.** The repo's product direction
already exists and already declares itself the winning source for current
direction and settled decisions; most subsystems already have a canonical
`docs/ai-context/<subsystem>.md`. Writing a direction means updating the
matching existing doc (adding or revising its end-state statement), never
standing up a parallel file — the single-canonical-home rule in
[`documentation-workflow.md`](./documentation-workflow.md#step-2--route-each-learning-to-its-one-canonical-home)
governs directions exactly as it governs any other learning. A direction earns
a genuinely new file only when no existing doc owns its area, and a new file
gets added to `AGENTS.md`'s routing per that same rule — it does not get to
skip the step just because it's the "totalising" artifact type.

**A direction is subject to the same public-disclosure check a plan is, before
it is committed — not after.** A totalising end-state statement can itself
contain unpatched-vulnerability details, an auth-bypass shape, or an
abuse/fraud path — and a direction is published, as an approved plan now is. A
plan gets the check at approval, before it is committed on its feature branch
(`claude-core.md` Planning rule 3); a direction that updates a canonical
`docs/ai-context/` doc goes live on `main` directly. Run the canonical
disclosure check —
[`workstream-tracking.md`](./workstream-tracking.md#what-must-never-happen)'s
definition, the one every other disclosure gate in this repo references rather
than restates — before committing a direction; a direction that fails it takes
the same private/manual path a disclosure-carve-out workstream would.

### The increment test

**Establish what the increment makes true, what bounds it, and how completion
will be recognised** (#124, 2026-09-18, replacing the categorical form below).
Universal wording — "all", "every", "everything", "any and all", "exclusively" —
can describe a bounded requirement holding across many affected paths, or an end
state spanning several increments. **Determine which it describes; the wording
alone does not decide.** Where the intent makes additional work belong merely
because the eventual direction needs it, surface the boundary question before
detailed planning: write or update the direction, then cut the first increment
out of it. Don't narrow the requester's words to make a test pass — the
totalising sentence stays intact in the direction, which is exactly where it
belongs — and don't split work that is one coherent change merely because its
sentence needed the word "every".

**Why this replaced a categorical rule.** It used to read "a universal
quantifier in the intent sentence *means* you're holding a direction", and the
planning contract's scope assessment now says the opposite: phases, breadth and
universal wording do not automatically require a split. A rule and its contract
disagreeing on the entry path is worse than either, and the categorical form is
the one that lost.

**Attributed to the change rather than to David**, deliberately. He approved a
planning contract that entails this, and never ruled on this wording — so a
`(David, ...)` stamp here would put his name on a consequence someone else
derived, which is exactly the kind of claim a later session cannot check and
will not think to question. The rule stands on the contradiction above, not on
whose initials are next to it.

**A *Phases* section that separates independently shippable pieces is a reason
to consider separate plans, not a verdict.** Assess whether separation reduces
uncertainty, simplifies verification, or delivers useful outcomes sooner,
against the dependencies and the cost of intermediate states. The distinction is **independent
deliverability**, not the mere presence of ordered steps — a single increment
can legitimately need an ordered migrate → rollout → verify sequence, and that
is not a split signal. It's a split signal when a phase could ship, be
correct, and be verified **on its own**, without a later phase landing (PR
#404 had three phases before round 1, each a separable subsystem: resolver,
metered limits, engine bands). `AGENTS.md`'s planning steps ("propose a
phased plan") describe this ordered-steps case, not the split case, and are
not in tension with this test once read that way.

**Narrowing to one increment is a stated decision, not a silent scope
drop.** [`agent-working-rules.md`](./agent-working-rules.md#pre-plan-intent-is-the-source-of-truth)'s
pre-plan-intent rule carries the exception directly: narrowing to increment A
is not the failure it catches, provided B is named in the plan's cited
direction rather than silently absent.

### The affected-surface inventory (David, 2026-08-13)

**Run this before Problem/Direction are drafted, not after — it's what tells
you whether the increment you're about to cut is the right one.** Any change
that touches a *pattern* rather than a single call site — a permission shape,
a data-derivation rule, a naming convention, anything with plausible siblings
— gets a mechanical inventory before the plan's scope is written down, using
the same discipline the class-sweep protocol already requires at fix time
(*"A finding names an instance; the fix owes the class"*, below): name the
class, write a mechanical oracle that finds every instance, run it, and scope
the plan against the actual hit list — not a recalled one.

**The requirement is a property of the oracle, not a command: its corpus
must be the tracked set.** The inventory asks *what does this repository
contain*, and "the tracked set" is that question's definition — so any search
whose corpus is narrower or wider answers a different question and reports a
hit count the plan should not be scoped against. `git grep -n '<pattern>'` is
the example that satisfies it. **Deliberately only one** — the previous
version offered `git ls-files` "piped into whatever you like" as an
equivalent, and that pipeline searches the *filename stream*, not file
contents: `git ls-files | rg <pattern>` returns **no hits** for a pattern
present in five tracked files. An example offered to illustrate the property
must itself satisfy the property, and a second example is a second chance to
get that wrong.

**This is stated as a property because six successive rounds of stating it as
a command failed** — each fix correcting the previous invocation's symptom and
leaving the class untouched. What each alternative gets wrong, stated as the
**difference from the tracked set** rather than as a hit count:

| invocation | what it gets wrong |
|---|---|
| `grep -rn` from the root | **over**-counts — walks `.git`, `node_modules`, and generated output, so N includes non-source copies |
| bare `rg -n` | **under**-counts — skips hidden directories, so a heading present only in `.agents/PLANS.md` is invisible to it, and `.agents/`/`.github/` are where this repo's process sources live |
| `rg -n --hidden` | the `grep -rn` problem returns: `.git` is back in the corpus |
| `rg -n --hidden --glob '!.git'` | **under**-counts — ripgrep honours VCS ignore rules, so it misses the tracked-but-gitignored `artifacts/overhype-me/.env.local` that `git grep -l` finds |
| `git ls-files \| rg` | searches **filenames**, not contents — no hits for a pattern that exists only inside files |

**No totals appear in that table, and that is the fix rather than a style
choice.** Earlier versions quoted probe strings and stated counts like "returns
zero files" — and each was **false at its own commit**, because writing the
probe into this file made this file a hit. A count is a property of the tree at
an instant; a *delta* ("misses this tracked file that `git grep` finds") and a
*mechanism* ("honours ignore rules") stay true as the tree changes. Cite the
delta and the mechanism; never the total.

A filesystem walker (`ls`, `find`, `grep -r`, `rg`) answers a question about
the *disk*; use one only when that is genuinely what you mean. An oracle that
silently skips a tracked file is the false-completeness failure below,
arriving through the tool rather than the prose.

**The corpus is one axis; reach is the other.** When the class is the uses of
one TypeScript declaration, a text search over exactly the tracked set still
misses the users that import it through a barrel or under an alias, since they
share no text with it. Where the repository's map is adopted and enabled, that
class takes the map's symbol query beside `git grep`, and its `unresolved`
section is read by hand
([`agents-core.md`](../../.agents/core/agents-core.md), *Query the structure
before you change it*). That is not a second example of the corpus property
above; it answers a question the corpus cannot.

**This is the same move, moved earlier.** The class-sweep protocol exists
because a reviewer's cited instance is never guaranteed to be every instance.
Running that discovery step at *plan entry* instead of waiting for review to
find the gaps one round at a time is strictly cheaper — the search costs
seconds; a review round costs a full loop iteration. PR #425 is the origin
case in both directions at once: the plan moved the tier-derived permission
gates it *already knew about*, and the CI guard built mid-loop (round 1)
would have produced the complete inventory in about two seconds if it had
existed at plan-entry instead of being invented three review rounds in. Three
rounds of findings were substantially the enumeration this section would have
front-loaded.

**What this is not**: an argument for enumerating call sites *inside the plan
document* — the specification test right below still says the compiler
should enumerate typed call sites, not the prose. The inventory here is a
**discovery step that determines scope**, whose *initial* run comes before
drafting and which is re-run whenever the class, oracle, or scope moves (see
below); its
output is "these N files match the pattern, so the plan covers all N" (or
explicitly phases/defers some of them), not a list pasted into the plan for a
reviewer to check off. A raw-SQL / untyped-writer surface — exactly the
carve-out the specification test names below — is where this matters most:
the compiler cannot enumerate those sites at review time, so if the inventory
didn't find them at plan time, nothing will until production.

**Bugfix mode gets the identical discipline at diagnosis, not planning**
— per-bug step 5 (*Establish the blast radius*) below is this same inventory,
oracle-backed, scaled to one bug's call graph instead of a repo-wide pattern.

**Some classes cannot be mechanized at all, and that is a recorded outcome
rather than a dead end.** A semantic class with no searchable signature — a
data-derivation rule is the obvious example, and it is one of this section's
own triggers — has no oracle that finds every instance, however the regex is
written. The class-sweep protocol below already handles exactly this at fix
time (*"If the finding genuinely cannot be mechanized (a pure design/semantics
finding), the reply says so — that inability is itself a signal, and the
round's two assessments weigh that finding as such"*), and the
same escape applies here: **record that the class cannot be mechanized, and
route the scope call to judgment/escalation.** What is forbidden is the third
option — running a nominal search that does not actually find every instance and
then claiming inventory-backed scope. That is worse than skipping the step,
because it launders false completeness into the plan's scope, which is the
precise failure this section exists to prevent.

**Re-run the oracle whenever the class, the oracle, or the scope changes, and
once against the final revision.** The inventory is a pre-drafting step, not a
one-time one: if drafting or review refines the affected class or adds an
in-scope mechanism, a hit list produced for the earlier, narrower class is a
**recalled** inventory wearing a mechanical one's authority — which is the
failure this whole section exists to prevent, arriving through staleness
instead of through scope.

**If the inventory is expensive or the pattern's boundary is genuinely
fuzzy, say so** — "inventoried via `git grep -n <pattern>`, N hits, list attached;
M borderline cases excluded because <reason>" — rather than skipping it
silently. An inventory that ran and found nothing new is worth stating too,
since a reviewer otherwise has no way to tell "there was nothing to find"
from "this was never done."

**Where that statement goes differs by mode, and the destination field has to
exist in the mode being addressed** — checked, not assumed:

| mode | field | where |
|---|---|---|
| feature | **Settled Decisions** | `.agents/PLANS.md`, and the PR body's feature block |
| bugfix, Tier A/B | **Blast radius** | the bugfix oracle — *what else calls this / shares this path, and what you checked* |
| bugfix, Tier C | **Why this is trivial** | the Tier C block, which deliberately carries none of the Tier A/B fields |

Tier C lands there rather than getting a field of its own for a reason worth
stating: a Tier C classification already asserts there is no pattern surface
to inventory, so the inventory statement *is* part of the triviality argument.
And it is self-checking — **an inventory that turns out expensive or fuzzy on
a Tier C fix is evidence the tier is wrong**, not an exception to be recorded
and moved past.

Naming a field a mode does not have is not a wording slip: it leaves the
exception unrecordable, or drags the fix into a ceremony that mode exists to
skip. Both failures shipped in this section's first two drafts.

### A completeness claim carries its oracle, or it is not a claim (David, 2026-08-25)

**A plan may assert that a set is complete, that a behavior is inert, or that a
state is unreachable only when one of two things holds: a mechanical oracle
enumerates the class, or a construct in the design enforces the property.
Prose is neither.** Where neither is available, the property is written as an
open uncertainty and does not become a Settled Decision.

This is the affected-surface inventory's rule generalised past inventories. The
inventory section already requires a mechanical oracle for a *pattern being
changed*; this extends the same requirement to every load-bearing property a
plan states about the world — because those are what a reviewer, and later an
implementer, take as given without re-deriving.

**The evidence is PR #568, which produced the same failure three rounds
running** — and the third instance is why this is a rule rather than a note:

| Claim | Basis | Outcome |
| --- | --- | --- |
| "The credential class has exactly one member" | asserted from a search whose output was mis-read | wrong — three members |
| "The sync surface is four methods" | asserted from call sites | wrong — twelve, via an interface satisfied by assignment rather than by an explicit call |
| "The fake is CI-only" / "the toggle is inert under fake" | asserted in prose, enforced nowhere | wrong — the design permitted exactly what the document forbade |

The plan had already *recorded* the round-1 lesson in its own text — "an
inventory whose class definition requires a judgment call at classification
time is not mechanical" — and then made two further unbacked claims on the same
page. **Writing a lesson down is not a control.** A rule that only fires when
recalled will not fire; this one fires against an artifact, at the moment a
sentence claiming completeness is written.

**The operational test, applied to any such sentence: *where is this
enforced?*** A satisfying answer points at one of exactly two things, and both
have a failure mode the rule has to name, because the plan that prompted this
rule hit both.

**An oracle — run, recorded, and reconciled.** *Naming* a search is not
carrying one. The first row of the table above had an oracle: it was run, and
its output was misread, because the class it searched for still needed a human
judgment to sort the results. So the requirement is three things, not one: the
oracle is **executed against the revision under review**, its **actual output
is recorded** in the plan, and the plan **states how that output maps to the
claim** — which hits it counts, which it excludes, and why the partition needs
no interpretation. An oracle whose results a careful reader could sort two
different ways has not established anything.

**A construct — in the implementation, not in the plan.** A construct is a
predicate, a type, a schema constraint, or a runtime refusal that will exist in
the shipped system and make the violation impossible. **A table in a plan is
not a construct.** That distinction is the whole third row of the table above:
revision 2 of the Stripe plan carried a resolution table whose row read
`| fake | Fake driver |`, and "the fake is CI-only" was true nowhere except in
the surrounding prose. A table earns the claim only when each row names the
concrete mechanism that enforces it — and then the row is judged by that
mechanism, never by being tabular. Formatting is not enforcement.

An unsatisfying answer points at another sentence in the plan. If the answer is
a sentence, either add the construct or downgrade the claim.

**This rule does not license implementation detail in a plan, and does not
collide with the specification test below.** The two govern different
questions. The specification test governs *what a plan says*: leave out
anything the compiler, the test suite, or diff review would catch. This rule
governs *whether a property may be stated as settled at all*. Satisfying it
takes one clause naming the mechanism — "refused at boot when the mirror is
non-empty" — not the code that implements it. A plan that starts describing the
assertion has stopped satisfying this rule and started violating the other one.

**But "a check enforces it" is not a free pass, and a test is not a construct.**
A construct *prevents* the state; a test *detects* it, after the fact and only
if someone writes it. So a claim whose only backing is a future test is not
settled by naming that test — it is written as **checked**, not as *cannot*,
and the plan says which it has. The difference is not pedantry: "the fake
cannot reach a real database" and "a test would catch the fake reaching a real
database" license completely different downstream reasoning, and it was the
first that this repo's Stripe plan kept asserting on the strength of the second.

The two paths therefore answer different questions, and neither substitutes for
the other:

- **The oracle path is for claims about what the repository contains today** —
  and must be run today, with the output recorded and mapped. A search that
  will be run later establishes nothing now.
- **The construct path is for claims about the system being built** — and the
  named mechanism must be one that makes the violation impossible when it
  exists: a predicate, a type, a schema constraint, a runtime refusal. A guard
  that fails the build qualifies for claims about repository contents, because
  it stops the violating state from landing; it says nothing about runtime.

Everything else — a test, a review step, a convention, a comment asking future
editors to be careful — supports "we would find out", never "it cannot happen".

**"Unsupported by convention" is not "unreachable by construction," and the gap
between them is where these defects live.** A property that holds only because
nobody has yet set the variable, run the command, or clicked the toggle is a
habit, not an invariant, and a plan that calls it an invariant has mis-stated
its own safety. When the distinction is genuinely load-bearing — a safety
property, a security boundary — say which of the two you have.

**Why this is cheap to comply with.** Most completeness claims in a plan are
not load-bearing and can simply be dropped to ordinary description. The rule
bites only on the ones a reviewer would rely on, which is precisely the set
worth the cost of an oracle. And an oracle written at plan time costs seconds;
the same gap found at review time costs a round, and found after merge costs
whatever the property was protecting.

### A plan specifies invariants, not implementation (David, 2026-08-12)

**The test, applied to any line you are about to write into a plan: if the
plan never mentioned this, what would catch it?** If the answer is the
compiler, the test suite, or a code reviewer looking at the diff, the line is
costing review rounds to find what the toolchain finds for free. If the answer
is *nothing*, the line is why plan review exists.

**Where this came from.** PR #421's round 4 produced eight findings. Traced
against that question: the compiler would have caught one (a required column
with no default makes an uncovered insert fail to typecheck), running the test
would have caught another (an assertion that could not be true), diff review
probably a third. One was plan-only and worth nothing. **One was plan-only and
load-bearing** — two sibling plans whose deploy order was constrained in both
directions, which no compiler, test, or single-PR reviewer can see. One in
eight justified the round.

Contrast PR #422's first round: ten findings on PostgreSQL enforcement
mechanics — trigger event coverage, `ENABLE ALWAYS`, statement-level TRUNCATE,
ownership reach. **Not one is catchable by a compiler, a test, or a diff
review.** A security boundary wired wrong compiles, passes, and reports
success while being fake. So the answer is not "write shorter plans" — it is
**cut by category**.

**Stop specifying:**

- **Call-site enumeration — but only where the call sites are statically
  typed.** State the invariant (*every writer to this table carries the
  snapshot*) and let the compiler enumerate the writers: a list of call sites
  in a plan goes stale silently, while a `NOT NULL` column on a Drizzle-typed
  insert is a list that cannot.

  **The exception is load-bearing in this repo, and a review of this very rule
  caught it: raw `db.execute(sql\`INSERT INTO …\`)` is not checked against the
  table type.** Ten tables here are written that way — `admin_config`,
  `ncmec_reports`, `upload_image_metadata`, `quarantined_memes` and others —
  so a raw writer compiles clean and fails only when that production path
  reaches the database. **A plan that changes a table's write contract
  therefore still owes a repo-wide writer inventory** (`grep` for the table
  name, not just the typed call sites), and says which writers are raw. The
  compiler is a substitute for enumeration exactly as far as the writers are
  typed, and no further.
- **Test assertions and their expected values.** State what must be true. The
  engineer writing the test derives the assertion, and a wrong one fails
  loudly.
- **Step-by-step implementation sequences** for ordinary code. Ordered steps
  for a *migration* are a different thing and stay.

**Keep at full depth** — the four things no downstream check can catch:

1. **Data model and migration shape.** Often irreversible.
2. **Security and privilege boundaries.** The wrong version is
   indistinguishable from the right one at runtime.
3. **Sequencing and dependencies between separate plans or PRs.** Structurally
   invisible to any reviewer looking at one diff.
4. **Product semantics.** Whether this is the right behaviour at all.

**The trap to avoid: the plan is the reviewer's oracle for the *code*.** A
David-approved plan's intent and invariants are pasted into the implementation
PR so the reviewer can catch a build that quietly narrowed scope. A vaguer plan
makes that unfalsifiable. So the plan stays **precise about intent and
invariants** while becoming **less detailed about implementation** — different
axes. Length is not precision: #421 ran to 1212 lines and still contradicted
itself about which sibling shipped first.

**And "the plan is the oracle" is only true of the sections the PR actually
pastes.** `.github/pull_request_template.md` carries **Direction, Product
Intent, Must Not Change, Settled Decisions** — nothing else of the plan
(under the acceptance lock, an implementation PR adds its `Acceptance:`
line: `planning-contract.md`, section 9), and
[`code-review.md`](../engineering/code-review.md#the-review-oracle-the-pr-body)
points the reviewer at those fields rather than the whole plan. An invariant
that this rule keeps at full depth but leaves sitting in a *Data Model*,
*Security* or *Proposed Design* section is therefore **not in the oracle at
all**, and an implementation can violate it invisibly — the precise failure
the oracle exists to prevent.

So a plan owes one of two things for every load-bearing invariant: **state it
in one of the four pasted sections**, or **paste it into the PR's oracle block
explicitly alongside them** — in its sanitized form for a plan that failed the
disclosure check, which keeps the requirement and drops the restricted
specifics (`claude-core.md` Pull requests rule 3). *Must Not Change* is usually the natural home —
an invariant worth protecting is, by definition, something that must not
change. This was found by Codex reviewing this very rule, which is a fair
demonstration of the rule's own point: no compiler or test could have caught a
plan-review policy that quietly excluded half its own subject matter.

**Say this in the review request.** A reviewer asked for "a lens not yet
applied" will go find anything. Tell it plainly: *do not report what the
compiler or the test suite would catch — report what survives into production
invisibly.* That one sentence is most of the win, and it costs nothing.

**The same line decides how many rounds to spend, not just what to write
(David, 2026-08-13).** Once a plan's *design claims* are settled, remaining
findings are mechanics — and mechanics are what implementation verifies best
and cheapest:

- **Design claims must be settled in the plan.** What is a boundary versus a
  convention, what depends on what, which invariant holds in which state.
  Code review structurally cannot catch a wrong design that has been
  faithfully implemented, so these are worth as many rounds as they take.
- **Mechanics can ride to implementation.** Which PostgreSQL function raises
  on which argument, whether a fixture setup still passes, whether a count
  assertion is coherent. These announce themselves the moment code runs, with
  a stack trace and a line number, which is more than any review round
  produces.

**So a plan loop's real exit condition is "the design claims are right," not
"the reviewer stopped finding things."** PR #422 reached that point at round 2,
when the false claim at the centre of the plan — that triggers enforce
anything before an ownership transfer the owner can undo — was found and
corrected. Everything the round found after that was PostgreSQL mechanics,
bought at review-round prices. The residual risk is covered three ways
regardless: the plan mandates its own negative tests, Codex reviews the
implementation diff against the plan as oracle, and crash-class defects
surface on first run.

### Review loops need a stopping rule, not just a convergence target

A review loop's exit condition cannot be "keep going until the reviewer stops
finding things." An adversarial reviewer on a sufficiently detailed artifact
will keep finding things, and each fix adds surface for the next round.

**The apparatus that used to sit here — a criticality gate, a finding-count
trend, a plan-growth tripwire and an oscillation diagnosis, all self-policed by
the agent driving the loop — was deleted on 2026-08-20.** Its measured record
was 0-for-15 at stopping a loop, on product and meta loops alike. What replaces
it is the write-gate rule below (the loop ends when the judgement is that
nothing more is worth writing) and the ship gate (`claude-core.md`, *The
ship gate*: once both assessors say the oracle is met, a further finding is
a recorded gap unless it is a regression or reaches outside the pull
request), applied by the builder from two independent assessments (#96) —
never a count. The two-review limit stood here from 2026-09-20 to 2026-10-21
as the count that bounded the sequence; David retired it (below) because
what stops the builder stops the build. (An external adjudicator whose verdict decided stood here
until the #89 cut removed it; nothing dispatched now decides anything.)

#### Two classes outside the review loop: Trivial and Documentation (David, 2026-09-25)

**This is the rule's home.** Everything else in this section is the
**standard** loop, and each statement of it elsewhere — here, in
[`code-review.md`](../engineering/code-review.md), in
[`documentation-workflow.md`](documentation-workflow.md), in `claude-core.md`
— applies to the standard loop and points back here for these two, and to
*The prototype phase, per feature* below for the third thing outside the
loop, which is a phase of a feature rather than a class of change. `claude-core.md`'s
exempt-kinds table in *Review loops* summarises these bars for Claude Code
and defers here on any conflict.

**Trivial — "just do it."** **Only David declares it**, in words, for a
specific change; no agent assigns it — save the display fix, which the builder
classifies against a test he approved — and the PR body quotes his words.
Three standing declarations exist: a feature's phase declaration is the Trivial
declaration for the one-line registry PR that records it (*The prototype
phase, per feature*, below; David, 2026-09-28); and a **sync PR** — one
that delivers KITT's payload to a consumer and carries nothing else but the
memory-index lines the delivery needs — is Trivial, since its content was
reviewed in KITT where it was written (David, 2026-11-04, KITT's
`sync-fleet` skill); and a **display fix he asked for** (*The display fix*,
below; David, 2026-12-03). A consumer-owned change the sync needs, an overlay
answer or a settings entry, is its own PR under its own class. Each such PR
says which declaration it rides on, on a line of its own in its body —
`Review class: trivial`, `Review class: sync` or `Review class: registry`
(a prototype-phase PR: `Review class: prototype`) — the one thing the review
gate reads to exempt it from the rounds (no class opens the acceptance lock:
`planning-contract.md`, section 9), so the gate infers no class (David, 2026-11-11,
KITT #293; the gate's rule is `claude-core.md`, *Shared judgement on a
review round*). No
review of any kind is requested: no Codex round and no assessment — a stalled automatic pass gets one bare
re-request, which restarts it rather than requesting a round (`claude-core.md`,
*Waiting, and scheduled check-ins*, item 4). The change merges on green CI,
once that automatic pass has returned to be read (a phase registry PR and a
display fix do not wait even for that: *The prototype phase, per feature*,
and *The display fix*, below). Codex's automatic pass on PR-open
still runs; it is read for one thing, **a P1, which the builder judges and reports** —
fixed in a named commit, or merged with the reason in the merge report
(David, 2026-10-21; until then it held the merge for him), or, on a display
fix, which has usually merged before the pass lands, fixed forward in a new
PR (*The display fix*, below) — and nothing else
in it is acted on — save on a phase
registry PR, where it is read for nothing, P1s included (*The prototype
phase, per feature*, below; David, 2026-10-20). Each Codex thread is
resolved with one line citing his ruling, because the `main` ruleset will not
merge with a thread open. His reason: *"I might be wrong but I need that lever
to pull when I want quick changes."*

**The display fix — the one Trivial change the builder classifies** (David,
2026-12-03; nicknamed **Turbo Boost**, the jump that clears an obstacle
without stopping). David, on what his UAT runs keep finding: *"I think you
should be able to understand when a code review loop is required or not and
when you can simply make the small fix and get it done as efficiently as
possible"*; he chose the six types below, and that they apply whenever he
asks, in a UAT run or in chat ("q1 1. q2 1."). The principle: a review
protects what he cannot see, so a change needs none when **his eyes are a
complete test** (its whole effect is on the screen) **and what he looks at
is everything it touched** (the edit is local to that screen).

**Six types qualify:** rewording existing text (labels, placeholders, error
messages and alt text included); adding or removing static text or a static
image; moving a section up or down on one screen, or moving one element
within its section; restyling one element on
one screen (spacing, size, colour, weight, alignment); swapping a static
image or icon; and changing where a fixed link points.

A change of one of those types is Trivial by this standing declaration when
**all five lines** hold, **read off the finished diff, never off the
request**:

1. **Presentation only.** The diff changes words, the order of whole blocks
   (or one element's place within its section), one element's styling, a static asset, or a fixed link's destination, and
   nothing else: no identifier, condition, data value, key or handler, and
   no control added or removed.
2. **Local.** The edit is in that screen's own code — not a shared
   component, a shared class, a theme or a design token — and a moved block or
   element moves whole, its conditions and props untouched.
3. **Nothing reads it.** No code branches on the text, parses it or matches
   it, and it is not sent to an AI model — a prompt is behaviour. A test
   that asserted the old state is updated in the same diff and does not
   disqualify it.
4. **It is not legal, pricing, consent or email-template content**, where a
   wrong word costs more than looks.
5. **David asked for it** — told the builder to, since "Can you …?" is a
   question ([`agent-working-rules.md`](./agent-working-rules.md#a-question-is-answered-then-it-waits-david-2026-12-29)) —
   and the change is the one he described: words he
   gave, or the builder's that he approved.

**A move or a restyle carries one check of the builder's own**: the screen
is opened in a browser at phone and desktop width before the PR opens
(auto-merge leaves no later moment), since he
usually sees one size. The PR body says what was looked at.

**Five neighbours are named as not qualifying**, because each fails the
principle and looks as though it passes: adding or removing a button, input
or other control (function, not appearance); restyling a shared component,
theme or token (it reaches screens he did not look at); changing how a value
is formatted (empty, odd and foreign values never show in one look);
changing a sort order, a default or how many items show (behaviour); and
restructuring a layout — grid, breakpoints, what collapses on a phone (too
many states for one look).

**Anything that fails a line, or leaves the builder unsure of one, takes the
mode it would have taken** — bugfix or feature, unchanged — the one place a
doubt resolves to the heavier path, because the lighter one here removes the
review rather than the planning. What a qualifying fix gets: the session he
asked writes it, with no issue and no bugfix session; **the fixes of one UAT
run, or of one request, ship in one PR** (one-bug-per-PR guards a fix built
on an unreviewed fix, and independent display edits build on nothing); the
body carries `Review class: trivial`, quotes this declaration, and lists
each change — old → new for text, what moved or was restyled otherwise —
with the UAT step that found it, if one did, and `Refs #N` for that run's
workstream, and `Oracle source: no plan`; **it merges on green CI without waiting for
Codex's automatic pass** (David, 2026-12-18, KITT #367): auto-merge is
enabled when the PR opens, or, where the repository does not allow it, the
builder merges on the CI wake; the pass is read when it lands, and a P1 in it
is fixed forward in a new PR and reported, since merging reaches only the
Repl and publishing stays David's. A Codex outage therefore does not hold a
display fix, and **no model switch is asked for**: Fable, Opus or the
session's model writes it; and David looks at it once the merge is
synced. No regression test, no blast-radius note and no harvest-notes comment
are owed: lines 2 and 3 are the blast radius. Anything the builder would
flag about it goes on the run's workstream issue, or in chat alone when he
asked in chat. A feature in prototype phase never needs this, since
nothing of it is reviewed.

**Documentation — one Astra and Fable pass, with Codex's automatic pass as
one input.** For a change whose substance is prose: contracts, skills, memory
notes, docs sweeps, harvests, Manual chapters. Both assessors read the change
itself, from where the reviewed commit left `main`, against its intent, under
the documentation section of their shared brief
(`.agents/roles/review-proxy.md`). **The oracle is the decision the prose
records, quoted** — David's words, or the issue or merged PR where the rule
changed — so a sweep needs no fresh agreement. **Codex's automatic pass on
PR-open is waited for and handed to both assessors as one input**: no Codex
round is requested, and its findings are weighed like any other under the
Worth rule rather than acted on because Codex raised them. **The wait ends
only when that pass reports Completed** — a draft is reviewed once it is marked
ready, so the wait runs from then — and the pass is never composed without
Codex's result, because a review that has not returned is not a clean one
(Codex and Astra, #184 round 1). A pass still Running 15 minutes after the
request gets one bare re-request, and a second stall on the same head is an
outage, which the core takes to David; the PR then waits with everything else
Codex is holding (`claude-core.md`, *Waiting, and scheduled check-ins*, item 4). One batch of corrections follows and
the change merges on green CI; the batch is not reviewed again, and the merge
report says what it changed. Each Codex thread gets the reply review rule 6
gives any finding — fixed in a named commit, or declined with the reason — and
is resolved.

**Why Codex is an input and not the reviewer.** David's reason for the class:
Codex reviews prose adversarially, marks a word choice P1, and the loop then
builds fixes and guards for it, while Astra and Fable judge prose better. It
began as a trial with Codex's output kept out entirely, the planned repair
being this one if the pass alone missed what matters. **Seven trial PRs
(#170–#183) settled it** (David, 2026-10-04): Codex raised 26 findings, 17 of
which neither assessor raised — nine factual errors in one Manual PR, and on
#170 an instruction to read the bodies of issues anyone can file, in the
session that then merges — while the assessors raised 11 Codex did not,
including every question that was David's to answer. The 17 reached the batch
anyway wherever Claude read the threads despite the rule, and the two it did
not read on #170 were still on `main` when the trial was counted. Each reading
catches what the other misses, so the assessors get both.

**Neither class covers** a change to a script, a check, CI, a setting, a
permission or an agent role's definition, or one granting an agent latitude,
unless David has declared that specific change Trivial or a standing
declaration above covers it. Those stay in the
standard loop, and so does any change to the review loop itself.

#### The prototype phase, per feature (David, 2026-09-26)

**The feature is the primitive, not the repository.** Every product feature
is in one of two phases, **prototype** or **production**, and the phase
decides how much of this contract applies to a change to it. A new product
starts with every feature in prototype phase: *"everything is technically a
prototype until we've locked in some decisions."* A repository never flips as
a whole; features flip one at a time, and a repo carrying both phases is the
normal case, not a transition.

**Where the phase is recorded.** The consumer repo's
`docs/ai-context/overlay-declarations.md` carries a *Feature phases* section
(and, beside it, a *Tester tier* section naming the tier and the setting that
switches it on — required from the branch regime onward, below):
one entry per feature, its phase, the date it last changed, its regime and
branch, and the path of the feature's prototype directory. That directory
lives **with the code** — on `main` in the first regime, on the branch in the
second — and holds the questions file and a running one-line-per-item
**ledger of the shortcuts taken** (state held in memory, no auth on a route,
a secret in an environment variable, an input never validated), so a
shortcut taken on the branch is recorded where it was taken and the
hardening PR ports the ledger with the code it describes; the registry on
`main` never carries the ledger itself, since a branch-regime prototype has
no path to update it there. A feature not listed is in
**production** phase: the safe failure is more ceremony, never less. **The
entry is written before the first version's planning loop opens**, by its own
one-line registry PR in either regime (the branch-regime bullet below gives
its shape): every entry router reads the registry, so a loop resumed in
another session would otherwise run a production plan for an unlisted feature
(Codex, #173 round 2).

**What prototype phase keeps: the planning loop, for the first version**
(David, 2026-09-28, correcting the reading #168 merged that morning). *"It
MUST get a planning review loop. That's the whole point. We're planning
something new, trying to figure out how it should work, arguing back and
forth with you and Astra about the best way to accomplish the goal. What
we're cutting out is the code review loop once we've built it. We want to
prototype the RIGHT THING, but we don't want to code review it until we're
sure it really is the right thing."* So a prototype's **first version** goes
through the pre-plan conversation, a short plan — the design question the
prototype exists to answer, the hypothesis it tries, the surface it shows and
what it leaves out — Astra's review through the `plan-review-loop` skill, and
approval, exactly as a production-phase increment gets it — his words, or
his standing approval on the start test; the
questions file is that plan's product. **Every later version is built with no
loop**, on his feedback alone, *"so I can fix a quick bug or issue or try a
new variation without needing the rigor of a planning loop"* — unless he asks
for the loop in words for that version, which he can *"easily"* — the same
short plan through the same loop, on the feature's existing issue; the agent
never infers the ask. A UI or UX fix on a prototype is one of those versions.

**What prototype phase removes.** For a PR that touches only prototype-phase
features: no code-review loop of any kind (no requested Codex round, no
shared judgement), no `/simplify`, no UAT section, and none of
security, performance, observability or documentation as a bar — *"We must
not care about security, performance, observability, documentation, etc.
until we've locked a design and the feature spec."* and *"I don't care about
security issues or potential edge cases in a prototype."* (The rule read "no
plan document, no plan-review loop, no scope-of-work gate" from 2026-09-26
to 2026-09-28: his "no looping at all" was read as covering both loops, and
it covered one.) His "etc." covers the product-design principles too
(legible async status, no raw identifiers on a surface, and their kin): a
prototype follows them where they cost nothing, and a miss is a ledger line
for the flip, never a finding that starts a fix. The PR is opened and merged
by the same agent in the same turn, on green CI, its body carrying
`Review class: prototype` (*Trivial*, above; `claude-core.md`, *Shared
judgement on a review round*). Codex's automatic pass on PR-open still runs and is
**read for one thing**: a finding that reports the built feature failing to
run or produce reasonable output, which is fixed at prototype depth as a
further commit of the version — or, since the PR merges on green CI without
waiting for the pass, as a same-day follow-up PR on `main` when the pass
lands after the merge (David, 2026-10-21: *"Yes skim."*; Codex, KITT
#221 round 2, named the timing gap). Every
other thread is resolved with one line naming this phase and starts no fix.
**The one fix a prototype owes regardless of who finds it** is a defect that
stops the built feature running and producing reasonable output (David,
2026-10-20: *"the only bug fixes that you need to do during prototyping are
bug fixes that prevent the functionality that you've built from working. We
don't need to worry about edge cases, security, load handling, race
conditions, etc. unless they are directly going to prevent the code from
running and producing reasonable output that proves the system 'works'."*).
That is the test for a Codex finding, a reviewer's note or the agent's own reading
alike; anything short of it is a ledger line at most. **Once
the first version is approved, the only feedback that changes a prototype is
the product owner's** — once a version has reached him; before that, the
agent's own failing machine check is repaired by the agent (*What prototype
phase keeps of verification*, below), and a defect that stops the feature
working is fixed whenever it is found (above) — about how it feels to use, gathered the way the
`prototype` skill describes — and a defect he reports on it, a UI or UX fix
included, is the next version through that skill, never a bugfix and never
code-reviewed: bugfix mode is for already-agreed behaviour, and nothing about
a prototype is agreed yet. **Publishing
is never part of this**: the agent merges to `main` and stops; David decides
every publish (*"I'm the one who will decide when we publish"*), tests in the
development environment himself, and hands the link to the user when he is
ready.

**What prototype phase keeps of verification: the machine lanes, scaled**
(David, 2026-10-10). The 2026-09-28 reading took tests out of a prototype
with the review loop, and the cost showed the day a DojoOS session handed
David a list of manual steps to click through: *"Here's a good example of
what I want to avoid. I want as much testing as is required to prove that
what we're building works to be automated. Same lanes as we'll have in
production, but scaled to be appropriate for prototyping."* So a prototype
version carries three of the machine lanes
[`uat-doc-format.md`](../tests/uat-doc-format.md#lanes-where-each-step-is-verified-david-2026-10-07)
defines — `ci`, `scripted` and `live` — at a prototype's depth: the happy
path and the states the design question turns on, not edge cases, security
or performance. `ci` and `scripted` run before the merge like any check. A
`live` check is the read-only proof a claim that depends on the deployed
environment or a real vendor needs, and it runs where that environment is:
in the branch regime, after the push, against the prototype environment that
tracks the branch; in the `main` regime, after the merge's sync, in the
close-out slot post-merge verification already holds — in both, **before the
owner is asked for feedback**, so a failing one is a version that is not yet
ready, said so in the report, and the owner is not yet asked. A check that
would start a paid AI run is never a `ci` check, and in `scripted` or `live`
it is not read-only and runs under David's paid-run rule — a ceiling set before it starts, a 🛑 stop for a run whose worst case is $10 or more or a task past $10, and asking first past $100 a calendar month across every product, never in a loop that would pass the month's total ([`uat-doc-format.md`](../tests/uat-doc-format.md#lanes-where-each-step-is-verified-david-2026-10-07)). **A failing
machine check is repaired by the agent, before the owner is asked**: a
further commit of the same version at prototype depth — a `ci` or `scripted`
failure before the merge on the same PR, since that PR merges only on green;
a `live` failure found after the merge's sync, in the `main` regime, as a
further same-turn PR, merged the same way and synced; in the branch regime
always a further push — then the lanes run again, and the owner is asked
only when they pass (Codex, DojoOS #8). That repair and the fix of a
defect that stops the feature working (above) are the only changes to a
prototype that are not the owner's feedback: the repair because the version
has not reached him yet — *only the owner's feedback changes a prototype*
(above) is about a version he has been asked about — and the blocking
defect whenever it is found (David, 2026-10-20). They are the
agent's proof that the version works; they are not a review bar, and no
failing check starts a hardening fix — the repair is to the prototype, at
its depth, never a production-bar fix. **The human lane is the owner's feedback through the rail,
never a UAT script**: a prototype ships no UAT section, and David's time goes to
the question the prototype asks and to nothing a machine could answer — and
what an AI-generated image shows, beyond what anyone would verify the same
way, is his, never a machine lane's
([`uat-doc-format.md`](../tests/uat-doc-format.md#lanes-where-each-step-is-verified-david-2026-10-07), David, 2026-10-17)
(*"minimize my testing time while giving you as much autonomy as
possible"*). The checks are throwaway with the prototype — the flip's
hardening PR keeps or rewrites them under the standard loop — and *"no
tests"* in a vendored prototype technique (the `prototype` skill's upstream
body) is read as "no test as a bar", not as a ban.

**What it does not remove of the disclosure rules.** The questions file
and the ledger are prose that reaches a public branch, the way a plan once
did, so they get the canonical disclosure check
([`workstream-tracking.md`](./workstream-tracking.md#what-must-never-happen))
before their first push, and a shortcut whose ledger line would describe an
exploit path against a live prototype environment gets a sanitized line with
its specifics on the private path — the treatment an override on a
disclosure-gated subject already gets. The code itself is under the rule
every commit is under, whatever the phase: no secret and no customer data is
ever committed (Codex, #168 round 6).

**What it does not remove.** The phase is a property of product features. The
repository's machinery — CI, settings, permissions, the vendored KITT
payload, an agent role's definition — has no phase and stays in the standard
loop or the two classes above. A PR that touches **any** production-phase
feature is in the standard loop for the **whole** PR: the stricter rule wins,
because a mixed PR is exactly where a prototype shortcut reaches production
code unread.

**The flip is David's, per feature, in words.** No trigger fires it and no
agent infers it: *"I know when we've gotten to a place where the prototype
switches to a real product. You and I will be talking about this
constantly."* When he declares a feature production, its ledger becomes the
**scope** of the first production PR — the hardening increment — and that PR
runs in the standard loop. **Its oracle is the feature's agreed outcome, never
the ledger**: the owner's answers to the prototype's questions, carried into
the plan as Product Intent and Settled Decisions the way any feature's are,
so a hardening PR that clears every shortcut while regressing what the owner
approved fails review. **And in the `main` regime the hardening PR's diff is
not the feature**: the prototype's code merged unreviewed and is already on
`main`, so the diff carries only the ledger-driven edits, where the branch
regime's port carries the whole feature. So a `main`-regime hardening PR
names the feature's files in its body and in the round-context comment
posted before each review request, and the shared-judgement package pins
the same paths, so Codex and both assessors read the complete
implementation and not the diff alone — a latent defect nobody recognised
as a shortcut is exactly what the ledger cannot list (Codex, #168 round 6). The ledger exists so that this increment is a list to
work through rather than an archaeology of the code; it costs a sentence at
the moment a shortcut is taken. **The declaration is persisted before
anything else happens**: the feature's registry entry on `main` changes to
production, with the date, by its own one-line PR — in the branch regime
too, since every session reads the registry first and a resumed one would
otherwise route the hardening work back down the no-review path. Planning
starts only once that PR has merged. **Every one-line registry PR the phase
uses — at the start under the branch regime, at the flip, at abandonment —
is Trivial by David's phase declaration** (David, 2026-09-28: *"Yes,
trivial"*): the declaration is the one the Trivial class requires, in his
words, for that change, so the PR quotes it and merges on green CI with no
review of any kind, Codex's automatic pass on it read for nothing, P1s included (David, 2026-10-20: *"We're in prototype
mode. We don't fix any issues that don't prevent us from moving
forward."*) — and `pr-watch` never subscribes to it: it carries
`Refs #N` and `Review class: registry` (the review gate's exemption,
*Trivial*, above), owns no lifecycle and moves no label (Codex, #168 round 7). At the
flip under the branch regime the hardening PR's
close-out also **retires the prototype environment**: the deployment is
stopped and its database dropped once the owner's answers and the port are
captured, owned by the `prototype` skill, and where only David can delete
the host's deployment that step is an ask to him. **Questions still unanswered when he
declares are retired by the declaration**: they become the first items of
the pre-plan conversation, never a reason for another prototype version.
(An observable
trigger — the first time the user's real work exists only in the product —
was proposed and declined; the dissent is recorded so the next session does
not re-raise it.)

**A prototype can also end by being abandoned** (David, 2026-09-28, closing
a review finding). The declaration is his, in words, like the flip. In the
`main` regime the order is fixed: the code is removed from `main` first, by
a PR touching only the still-listed prototype-phase feature, so it merges in
the same turn; the registry entry is removed second, by its own one-line
Trivial PR — the other way round, the removal would touch a feature the
registry no longer lists, which this rule's own fallback reads as production
phase. In the branch regime the registry entry is removed, the prototype
environment is retired the same way as at a flip (deployment stopped,
database dropped; David's step where only he can do it), and the branch is
deleted or left for him to delete. Either way the workstream issue is closed
as *not planned*, with a comment naming the decision and the answer the
prototype gave, **once the teardown is confirmed** — in the branch regime
that may wait on David's host step, and until then the issue stays open at
`waiting:david`, so `/next` and `/status-all` keep surfacing an environment
still running (Codex, #168 round 6). Nothing is harvested, since nothing was decided about how
the system works.

**Where a prototype lives is decided by who is downstream of `main`** (David,
2026-09-27). Unchecked code is dangerous to a live product through three
couplings a user tier cannot gate: a shared process (an import that throws
takes the app down for everyone), shared data (a migration or a write to a
production table), and shared code (an edit to a module production already
uses). So there are two regimes, and the registry entry says which one a
feature is in:

- **Nothing downstream of `main`** — a product with no users yet: a
  prototype-phase feature lives on `main`, its PR merges in the same turn,
  and David publishes when he chooses. **This regime ends before the first
  user arrives, not when.** A branch made later and a registry line changed
  later remove nothing from `main`, so the product goes to its first user
  only once its registry lists no `main`-regime prototype: every feature that
  was one has been flipped and hardened through the standard loop, or its
  code removed from `main` by an ordinary PR — the same shortcuts a tester
  tier cannot gate are the ones this transition exists for. Publishing to
  that first user is David's, like every publish, and the registry is what
  he reads before it; an agent that sees a `main`-regime entry while he is
  preparing that publish says so as a blocking ask rather than letting the
  tier stand in for the transition.
- **Users downstream of `main`** — a product with live users, and every
  product from the day its first user arrives: a prototype-phase feature
  lives on a **`prototype/<feature>` branch of the same repository** and
  never on `main` while in that phase. A second deployment, the **prototype
  environment**, tracks the branch and has **its own database**, seeded from
  fixtures or a sanitized copy, never production's — and *sanitized* means
  the copy strips every contact and payment channel (email addresses, phone
  numbers, payment tokens and their like), so a bug in unreviewed code
  holding real credentials cannot reach a real customer (David, 2026-09-28).
  That strip is the floor every product applies, not the whole definition:
  the overlay's *Environment* section names the product-specific private
  content the copy also strips — uploads, messages, documents, addresses and
  their kin — and a product whose overlay names none seeds from fixtures,
  since a tester tier limits who can sign in, never what a bug in unreviewed
  code does with the rows behind the sign-in (Codex, #168 round 6).
  **Prototypes are serialised in this regime** (David, 2026-09-28: one
  environment per product): the registry entry names which branch the
  prototype environment currently tracks, a second branch-regime prototype
  waits for the environment or for David to ask for a second one, and a
  second environment, when he does, is declared in the overlay's
  *Environment* section like the first. Its integrations are the
  product's real ones, credentials included — a prototype that could not
  charge, send or write would not answer the question it exists to ask
  (David, 2026-09-28, declining a review finding that asked for sandbox
  credentials or disabled egress: *"The only people who will be running the
  prototype environment will know that their actions have ramifications"*).
  Only tester-tier members can sign in there, and that is the whole
  safeguard. **No PR is opened while
  the feature is in prototype phase** — nothing merges, so there is nothing
  to review, and David's declaration of the phase is the explicit "no PR"
  the pull-request rule allows; the branch name in the registry is the
  visibility — **and the registry lives on `main`, so the entry lands there
  by its own one-line PR**, opened before its first version's planning loop
  and never left on the branch alone: a session starting from `main` reads the registry to
  learn a feature's phase, and an entry only the unmerged branch carries
  reads from `main` as no entry, which is production phase. That PR is
  Trivial by his phase declaration (the flip paragraph above), quoted in its
  body beside `Review class: registry` (*Trivial*, above), and merges on
  green CI. It says `Refs #N` for the
  feature's issue, never `Workstream: #N`, so it owns no lifecycle and moves
  no label (`workstream-tracking.md`, *Closing an issue*); the same holds for
  the one-line registry PRs at the flip and at abandonment. The branch takes `main` in
  by merge whenever it needs newer product code, never by rebase. At the flip, the hardening PR onto `main`
  is a port through the standard loop with the branch as its reference,
  which is what "a prototype is never promoted" already meant. CI still
  runs on the branch so the environment builds; it gates no merge, since there
  is none, while the version's scaled machine lanes still decide whether it is
  ready for the owner (*What prototype phase keeps of verification*, above) — and a
  branch that opens no PR fires no pull-request run, so the consumer's
  workflow needs a push trigger on `prototype/**`, added when the tester
  tier is declared (a worker on #168 run 10 read the memory note on stacked
  PRs and saw the gap).

**The tester tier exists in every product** (David, 2026-09-27), named in
the overlay: a user tier beside the admin one, switched on by a configuration
setting. It gates two things — the **feedback rail** renders only for its
members, and only its members can sign in to a prototype environment. **It
is required from the branch regime onward, and not before** (David,
2026-09-28): in a product with no users there is nobody to keep the rail
from, so it renders for everyone and the first work is the first prototype,
not a full-loop tier — the tier is built through the normal pipeline before
the product's first branch-regime prototype, which is also before its first
user. What the tier does **not** do is isolate: hiding a screen never hides a migration, and that is why the
second regime is a branch and a deployment rather than a flag.

The earlier design put every prototype in a separate repository and Repl.
That was declined for a new product because it protects nothing there and
builds the product's infrastructure twice; the second regime keeps what was
right about it — a separate process and separate data — inside the one
codebase.

#### The write-gate rule: code written is code reviewed (David, 2026-08-22)

**Every tier**, in the standard loop (not the two classes above, nor a prototype-phase feature, above). The judgement happens *before* code is written, not after it is
pushed:

1. A round returns findings.
2. The judgement is made per finding: on a code loop from two independent
   assessments and the builder's own reading of them — both posted before
   anything is pushed; the review gate enforces that both are posted, and
   notes a push that came first (`claude-core.md`, *Shared judgement on a
   review round*). (A planning loop is not
   a review loop and this write gate does not govern it — see *Who judges*
   below.)
3. **Anything written** → the fixes are pushed, and another review round is
   *automatic and mandatory*. Back to 1.
4. **Nothing written** → the loop ends there, on a head the last round already
   reviewed.

Two invariants follow, and they are the reason for the shape: **no commit
ever merges unreviewed**, and **a loop always terminates on a reviewed
head**, because a stop precedes the existence of any new commit. The exit
ramp from eternal looping is the judgement that nothing more is worth
writing — never anyone skipping the review of something written.

This supersedes the 2026-08-21 internal tier's ending, which deliberately
stopped with the last fixes unreviewed and carried machinery to make that
mergeable. All of it is deleted rather than repaired: it existed to make an
unreviewed head safe, and an unreviewed head is now never mergeable. The
older "fix-round merge path" workarounds (David posting the trigger himself, <!-- retired-ok -->
recutting the PR) stay retired for the same reason.

**The cost, measured rather than assumed.** This paragraph used to say that
fixing even a typo costs a full round, and that the only question left was
whether acting on a finding was worthwhile — answered by
[`review-judgment.md`](review-judgment.md), which is still the only statement of
that test and still sets no target rate in either direction. The per-finding
question stands. What was missing is the one below it: **a system of
per-finding filters has no opinion about the length of the sequence it
produces**, and the sequence is what David pays for.

Measured across every review loop the shared-judgement design has run (2026-09-19,
five pull requests, 31 rounds, 112 findings): **48 of the 84 findings from round
two onward — 57% — landed on lines a fix from an earlier round in the same loop
had just changed**, and 67% were written for, so each fix round produced the
next. Codex alone took 6.5 to 11.4 minutes on every round that returned
findings. #120 ran eight rounds over 22 hours; #124 ran fifteen over 19.
**Script and prose findings behaved identically** (57% and 58% on an earlier
fix), so the shape is a property of the loop, not of the artifact.

#### The two-review limit on autonomous iteration (David, 2026-09-19)

**Retired 2026-10-21.**

**Retired** (David, 2026-10-21: *"This two review limit needs to go and you
need to start taking a much more autonomous role in development."* and
*"everything that stops you from working is a problem for me. The backstop
was always to keep you from going off the rails but we seem to have solved
that problem and I'd much rather have you use up too many tokens accidentally
occasionally than keep delaying our ability to build. We can always go back
and revisit the decision if need be."*). The heading stays because the rest
of the payload links to it; what it named no longer exists, and neither does
the rule that sent a review-loop-changing pull request to David after its
second review, nor the six-hour clock.

**What bounds a loop now is judgement, not a count.** The write-gate (code
written is code reviewed; the loop ends when the judgement is that nothing
more is worth writing) and the ship gate (`claude-core.md`, *The ship gate*:
once both assessors say the oracle is met, a further finding is a recorded
gap unless it is a regression or reaches outside the pull request) are the
stopping rules, and the Worth rule (`review-judgment.md`) decides each
finding. The builder decides when to stop, on every round, from the two
assessments, and says in the merge report what was recorded as a gap and
why. No round number brings findings to David. A corrected head that still
violates an agreed requirement or fails a required check is still not
mergeable: the builder fixes it or cuts it, and reports. What still goes to
David is a product decision the question test makes his (what the product
should do, an accepted user-facing consequence; `agent-working-rules.md`, *Which question is his*), a plan the start test sends to him, the irreversible list, and —
new with the review gate (2026-11-11) — its waiver when the assessors cannot
run; a push made before a round's assessments is noted by the gate and goes
to no one (2026-11-25; `claude-core.md`, *Shared judgement on a review round*;
`agent-working-rules.md`, *A reversible choice proceeds on the
recommendation*).

**The measurement that built the limit stands, as a reason to stop early
rather than as a rule.** On 2026-09-19, across five loops, 57% of findings
from round two onward landed on lines an earlier round's fix had just
changed, and 67% were written for: the sequence, not the finding, is what
costs. The builder reads that as a prior — a second batch is usually chasing
the first, and the ship gate's default, record the gap, is the ordinary
answer from the second review on — and may still write a third batch when
the judgement says it is worth it. The 2026-09-19 text, with its #124 cost
record and its shortfall rule, is in git history at this heading.

#### There is no budget any more (#89 cut, 2026-09-16)

**Who judges.** On a **code** loop (#96, David 2026-09-17) **Astra and a Fable
assessor advise independently and the builder decides from both**, investigating
disputed facts itself; a purely technical disagreement that survives is
settled Astra's way (`claude-core.md`, *Shared judgement on a review round*,
item 4; the Fable assessor's to settle until David moved it on
2026-12-21: *"I now want Astra to win in a tie between it and Opus"*), and
intended behaviour or an accepted user-facing
shortfall is David's where no settled decision already covers it and the
question test makes it his
(`agent-working-rules.md`, *Which question is his*). Neither assessment binds, and neither substitutes for his
answer — save the surviving technical tie just named, and an acceptance amendment, where both assessors agreeing to the
exact change is what opens a locked test, and no tie-break can stand in for
either (`planning-contract.md`, section 9).

On a **planning** loop (David, 2026-09-18) there is no triage to perform,
because there are no tiers to triage into: Astra and the builder are peers
reading one contract, Astra returns Markdown, and **the builder states the next
action explicitly** rather than deriving it from an assessment. A purely
technical disagreement that survives investigation and discussion is the
builder's to settle, with the reasoning recorded where it stays readable. The
plan reaches David for approval, which nothing else substitutes for (since
2026-12-18: his approval in words, or his standing approval of a plan that
passes the start test — `agent-working-rules.md`, *Plan-before-implementation
rule*). Until that
date the reviewer performed a required/recommended split in a schema field and
the loop stopped on it; that verdict-driven design is what the redesign
replaced.

**What went, and what nothing replaced.** A declared per-PR round budget, its
committed receipts, extension grants and their arithmetic, a round-count
cache, a merge-readiness receipt, a translation-delivery gate, and the
adjudicator that ruled from round 3. Measured across PR #91's ten rounds, not
one of them changed a decision. What each *finding* is worth stays a
judgement; what the *sequence* may cost is a judgement too, since the two-review
limit's count is retired (David, 2026-10-21): a loop ends when the builder,
from both assessments, judges nothing more worth writing, with
record-the-gap the ordinary answer from the second review on. (This
paragraph said the sequence's cost "is now a count" from 2026-09-20 to
2026-10-21.) The
thing budgets were compensating for was a builder writing code for every finding
because the decline was a paragraph it had to compose; the limit compensates for
something else, a sequence of individually-defensible fixes nothing was
counting.

**The tiers survive, and since 2026-09-17 they name what is downstream rather
than how strictly to read a finding.** `product`, `sensitive`
(auth/payments/migrations) and `internal` (guards, `scripts/`, skills, agent
contracts, process documentation, documentation harvests) each say who or what
bears the consequence, and nothing more — what is downstream of a change is asked of that change, not read off
this list. They set no threshold and select no
rubric — that sentence said both things at once until round 4 of #120 caught
it. The `internal` tier's old rubric
wrote only for "a very high chance of a critical flaw" and declined everything
else; that is a decline quota and it is retired with the fix quota it was built
to correct. What the tier still supplies is the thing no rule can derive: with
no money or data downstream, an internal consequence is weighed by its effect
on David's ability to direct agents and understand results, recurring
reversible disruption included.

What the 2026-08-20 decision got right survives in that weighting, not in
refusing review: every runaway loop this repo measured was internal tooling
reviewed at product rigor (PR #488 ran 22 rounds on a ~10-line guard change;
then #503, #526, #531, #534, #539, and #91's ten), so the strictness lives in
the write decision, sized to a class of artifact whose failure mode is
wrongly-blocking and whose real protection is GitHub's server-side rulesets.
Engagement is a proportionate reply, never a form that makes declining harder
to write than fixing. How long engagement *runs* is the builder's judgement under the ship gate,
not this paragraph's — it used to open "engagement stays one pass", which is a
round budget in a sentence about strictness.

**Codex review of product code is unaffected and is not negotiable** — for
product code in **production phase**. It is the safety net a non-code-reading
product manager depends on, and he has put two things outside it, in words:
a feature he has declared prototype phase, until he flips it (*The
prototype phase, per feature*, above), and a display fix he asked for,
which his own look verifies (*The display fix*, above).

#### What still bounds a loop

- **A clean automatic pass on PR-open is the whole ceremony** for an internal
  PR in the standard loop (Trivial and Documentation are outside it, above). Finding nothing, it needs no judge: nothing was written, so the head is
  already reviewed. The one exception is a PR whose plan took the private
  path, which the two assessors read against the full text once before
  merge, clean pass or not (David, 2026-10-12; `claude-core.md`, *Internal
  tooling: what is downstream*).
- **Never a second review of an unchanged head; always a review of a changed
  one.** The rule here used to read "no re-request without a behavioural
  change", which contradicts the write-gate it sits under: a documentation pull
  request whose review yields one worthwhile factual correction could then never
  be reviewed and never merge, or had to acquire an unnecessary change to buy
  the round. Measured: #125's two-sentence fix waited a week under exactly that
  reading. **Any changed head gets review before merge** — documentation-only
  changes and base-branch merges included — in the standard loop; a Trivial
  change gets none, a Documentation change's one batch of corrections merges without a second review, and a
  prototype-phase PR merges on green CI with the automatic pass read only
  for a defect that stops the feature working, by design (above). What is refused is a round requested
  merely to get a different answer on a head already reviewed as it stands;
  a stalled pass reviewed nothing, so its re-request is not one
  (`claude-core.md`, *Waiting, and scheduled check-ins*, item 4).
  (Astra, 2026-09-19.)
- **No count bounds how long iteration runs** (the two-review limit is
  retired, above); the write-gate and the ship gate do, by judgement. These
  bound what a single round is for.
- **Every review request carries pre-registered flip conditions** — what
  finding, what count, what change of shape would end the loop, written before
  the round runs, **each naming an observable read off the round rather than a
  judgement made in the moment**. **Within a round** it is the device with a
  working record (6-for-6), and it works because a condition written in
  advance collides with an event instead of waiting to be recalled. The
  sequence is bounded by the ship gate, not by a count.
- **A product decision goes to David immediately**, at any round, and is never
  ground through mechanically — a product decision being one no settled
  decision already covers and the question test makes his (`agent-working-rules.md`, *Which question is his*); a consequence a settled decision reaches is settled
  with it, and the reply names the decision ([`agent-working-rules.md`](agent-working-rules.md#a-reversible-choice-proceeds-on-the-recommendation-david-2026-10-10)).

### Findings are triaged against the artifact's real risk

Codex labels findings "Required Revision" — that is its job, and it is
correct to. **Accepting that framing wholesale is not.** Every finding gets
one of three responses, stated explicitly:

1. **Fix it** — the defect matters for this artifact.
2. **Accept and document it** — the finding is correct, and the cost of fixing
   exceeds the risk *for this artifact*. Say so, in the thread and in the file.
3. **Escalate it** — it changes intended behaviour or accepts a user-facing
   shortfall that no settled decision already covers, and the question test
   makes it his. That's David's
   ([`agent-working-rules.md`](agent-working-rules.md#which-question-is-his-david-2026-12-18)). A purely technical fork is not, and is settled in
   the loop; nor is a consequence a settled decision reaches, which is answered
   by naming the decision.

Response 2 is legitimate, and nothing here sets a rate for it in either
direction — the Worth rule decides per finding
([`review-judgment.md`](review-judgment.md)). Specifying compare-and-swap semantics
for a GitHub label write, in a solo-operator repo, because a reviewer correctly
noted a race, is response 1 applied where response 2 was right.

### A finding names an instance; the fix owes the class (David, 2026-08-08)

Reviewers cite specific lines. Treating the cited lines as the scope of the
fix is how loops grind: the artifact contains sibling instances the reviewer
didn't enumerate, the next round finds them, and the loop burns a round per
sibling. The origin case is PR #366: round 1 flagged "render credits
described as deployed behavior" at the cited spots; the fix addressed
exactly those spots; round 2 was three more `credit` references that a
single `grep -n credit` would have caught in round 1 — plus a referenced
doc path that didn't exist, which `ls` would have caught the same way. The
same day produced a third instance of the shape (a CLAUDE.md rule naming
one model tier where the real gate was "any non-default tier" — swept with
a grep only after David caught it). Three in one day, same failure: the
intelligence to fix each instance was present; the forced step from *this
instance* to *every instance of this type* was not.

So: **a finding is fixed when its class is empty, not when its cited
instances are.** For every finding, whichever agent is driving the fixes:

1. **Name the class** — restate the finding as a pattern ("the doc asserts
   credits exist as deployed behavior — anywhere"), not a location. The
   class statement goes in the thread reply, where a mis-diagnosis is
   visible and contestable instead of implicit.
2. **Write a mechanical oracle for the class** — the `grep`/`ls`/`find`/
   one-liner that detects *every* instance, not just the cited ones. If the
   finding genuinely cannot be mechanized (a pure design/semantics finding),
   the reply says so — that inability is itself a signal, and the round's
   two assessments weigh that finding as such. **Where the repository's map is
   adopted and enabled, a class made of the uses of one TypeScript declaration
   takes `node scripts/map.mjs dependents <file>#<name>` as its oracle beside
   `git grep`**: it reaches users behind barrels and aliases that share no text
   with the declaration, and it names what it could not resolve
   ([`agents-core.md`](../../.agents/core/agents-core.md), *Query the structure
   before you change it*).
3. **Sweep the full scope before fixing, fix every hit, re-run the oracle
   to zero.** Scope defaults to the whole artifact/diff and widens to the
   repo when the class plausibly lives outside it. The reply cites the
   oracle and its post-fix result — a skipped sweep is then visible as a
   missing line in a public reply.
4. **Before each round's push, re-run every prior round's oracle.** A
   round-3 edit must not silently reintroduce a round-1 class; this re-run
   is what makes "re-fixing the same thing round after round" structurally
   impossible rather than merely discouraged.
5. **A recurrence of a swept class in a later round is a process failure by
   definition** — the class was misnamed or the sweep skipped. It is the
   "repairing an earlier round's fix" causal flag made mechanically
   detectable: it gets flagged as such in that round's record, and the class
   is re-named from the recurrence rather than patched at the new instance.

When instance = class — a genuinely one-off defect with no plausible
siblings — saying so in the reply *is* the sweep. The obligation is making
the generalization step explicit every time, not grepping ritualistically.
A class that outlives its PR (a repo-wide, durable pattern) is a CI-guard
candidate at loop close, per the standing recurring-failure-patterns rule.

### The scope-of-work gate (David, 2026-08-15)

Before any plan-review loop opens (for a feature in production phase and
for a prototype's first version; a later prototype version opens no loop and
passes no scope gate unless David asks for the loop in words —
[*The prototype phase, per feature*](#the-prototype-phase-per-feature-david-2026-09-26)),
the pre-plan conversation's outcome is
compressed into a **scope of work David explicitly agrees to**: the direction
served, product intent for this increment, must-not-change, settled
decisions, the explicit scope boundaries (what is already decided to be
*next* or *never*), and the artifact's ceremony tier. (A 1–100 criticality
rating was agreed here too, for the gate deleted on 2026-08-20; the tier
carries what it was for.)
**That agreement is the loop's authority to run autonomously to its end,
and the build's authority to start when the finished plan passes the start
test** (David, 2026-12-18; `agent-working-rules.md`,
*Plan-before-implementation rule*) — it replaces the retired per-round
check-in (below) as
David's control point at the front of the loop, and since that date it is
the main one: explicit plan approval at the back remains for a plan the
start test sends to him; his own feedback on the scope or a draft, whenever it
comes, gets the builder's plain-English reading of it stated beside the
revision, with no wait for him to confirm it (David, 2026-11-14;
`claude-core.md`, interaction rule 15). **The agreed scope of work is also the review oracle
itself** — it is handed to the reviewer verbatim, every round, as the thing the
plan is checked against. The corollary is the escalation rule: anything that
would *change* the agreed scope of work — a change to intended behaviour, a
user-facing shortfall being knowingly accepted — is outside the loop's
authority and is David's where no settled decision already covers it: written
into the plan and named in the approval readout, never a mid-loop stop, and
a plan holding one fails the start test's first line
([`agent-working-rules.md`](agent-working-rules.md#a-reversible-choice-proceeds-on-the-recommendation-david-2026-10-10)); a mid-loop addition the plan cannot be correct without
asks, a scope addition the plan can do without is taken as *next* and
reported, and a split is proposed in the plan (David, 2026-10-21), however
the loop is otherwise pacing itself. (Claude's enactment of the gate's mechanics lives in
the `plan-review-loop` skill.)

**A purely technical design fork is not one of them** (2026-09-18). Two
approaches serving the same agreed behaviour, scope and explicit constraints are
the loop's to settle — through investigation and discussion, and if the
disagreement survives both, by the builder, with the reasoning recorded. This
list used to name "a product/design fork", which a technical fork also satisfies,
so an agent could read the escalation rule as negating the tie-break the same
redesign grants and send David a question the loop was built to keep off his
desk. **What does not become negotiable is a constraint David required
explicitly**: a requirement does not stop being his because it happens to be
about technology. (The code review loop's own escalation list, under *The
post-round judgement* below, carried the same "product or design fork" wording
until 2026-09-20 and is now narrowed the same way. This parenthesis used to
call it "correct as written", which is how the defect survived a round that
was looking straight at it — vouching for a sentence is not reading it. **It is not that the code loop lacks a technical tie-break** — *Who
judges* above gives a surviving purely technical disagreement to Astra there
(to the Fable assessor until 2026-12-21), and `claude-core.md` (*Shared judgement on a review round*, rule
4) says so on `main`. This parenthesis
claimed the opposite for one round, which is this very paragraph's warning
happening to the paragraph itself: added at #124 round 7 to stop an escalation
rule negating the planning tie-break, it negated the code loop's in the same
breath. Corrected at round 9 `4049773956`.)

**The scope gate now carries a second opinion (David, 2026-09-09).** Before the
plan is written, the reviewer is given the oracle alone and asked whether the
thing should exist and whether the boundary is in the right place. David sees
its answer beside the driving agent's before he says go. It is the cheapest
place in the system to catch "we are about to build the wrong thing", and it
costs one round against a document a page long.

### The post-round judgement

Every substantive round pauses before any fix is implemented: triage first
(nature, affected area, disposition, and whether the finding sits in code an
earlier fix in this loop already changed), then the judgement is made per
finding — on a code loop from two independent assessments the builder weighs but
did not write. (A planning loop has no round to judge in this sense; *Who
judges* above says what happens there instead.) The agent driving a code loop
does not make that call alone:
self-policing is precisely what the 0-for-15 record measured, and
eleven-for-eleven on #91 measured it again after the worth rule was written.

What is David's whatever the assessors say: a genuine product or behaviour
fork, and any change to intended behaviour or knowingly accepted user-facing
shortfall, where no settled decision already covers it and the question
test makes it his (`agent-working-rules.md`, *Which question is his*) — on a code round a
🛑 that stays open until he answers, since the plan is already approved and
there is no readout to carry it (the Claude core's *Shared judgement on a
review round*, rule 5; [`agent-working-rules.md`](agent-working-rules.md#a-reversible-choice-proceeds-on-the-recommendation-david-2026-10-10)); a consequence a settled
decision reaches is settled with it, and the reply names the decision; a
disclosure question is his; so is the review gate's waiver, for when the
assessors cannot run (the Claude core's *Shared judgement on a review
round*); a scope addition is taken as *next* and reported,
and a split is proposed in the plan (David, 2026-10-21). **A purely technical design fork is not among them** — it is
settled in the loop, with Astra holding the tie-break on a code round. This list read "a product or design fork" until 2026-09-20, which a
technical fork also satisfies: the same defect, and the same sentence, that
the paragraph fifty lines above had already diagnosed and fixed in the
planning list.

A round with **no findings** needs no dispatch: there is nothing to assess,
and the loop ends on the head that round reviewed — except on a PR whose plan
took the private path, where Codex saw only the sanitized oracle, so its
silence says nothing about the restricted requirements; that PR's clean
round is assessed once against the full text before merge (David,
2026-10-12; `pr-watch`).

**A round that did return findings is dispatched, whatever those findings look
like** (David, 2026-09-18). The exemption here used to extend to a round "whose
findings are all reasoned declines, so nothing gets written", which was
coherent while a dispatch produced a binding verdict — a round that wrote
nothing needed no verdict. Under two advisory assessments it is circular: a
reasoned decline is what the assessments *produce*, so reading one's own guess
that the findings will all be declined as grounds for skipping the assessments
ends the round on the builder's judgement alone. That is the exact behaviour
the shared judgement replaces. Note one status line either way, so the
discipline stays visible; the review gate also fails a findings round
missing either assessment (`claude-core.md`, *Shared judgement on a review
round*).

**Trivial nits do not skip the judgement** (David, 2026-08-22, the write-gate
rule). Writing for them is exactly the decision it exists to make: under this
rule a typo fix costs a full mandatory review round, so "it's only a nit" is
precisely the trade the loop must not settle for itself — in either direction,
since the same arithmetic that forbids skipping the judgement is what makes an
unworthy fix expensive.

**Scope: every code-review loop** — feature and bugfix, whichever agent is
driving it. A planning loop is not a review loop and is judged under *Who
judges* above; it takes the tier of what it is planning, because a wrong plan
for product code becomes wrong code. The tier names what is downstream; it is
neither a threshold nor a number of rounds.

**Plan approval is David's** — his words, or his standing approval applied
by the start test (`agent-working-rules.md`, *Plan-before-implementation
rule*) — whatever a code loop does.


## Bugfix mode (routed or declared, one bug per PR, tiered by what the fix touches)

A focused fix-and-ship loop for a bug — restoring behavior that was already
agreed, not deciding new behavior. Entry is routed or declared, always
visible (see *How each agent enters/exits a mode* below).

**What bugfix mode saves is the planning ceremony, not the verification.** It
drops the plan file, the pre-plan conversation, and the multi-round plan-review
loop — the genuinely expensive parts, and the ones that mitigate a risk a fix
rarely carries ("we chose the wrong approach before any code existed"). It does
**not** license thin verification: a small-looking fix can still have wide
consequences, and several entries in this repo's own
[`known-failure-patterns.md`](./known-failure-patterns.md) are defects whose
shipped tests passed and which were caught only in code review.

### One bug, one branch, one PR (David, 2026-07-26)

**Bugfix mode does not batch.** Each bug gets its own branch off current
`origin/main`, its own commit, and its own PR, opened as soon as the fix is
verified — no waiting for a "create the PR" signal, no accumulating several bugs
on one branch.

Batching was costing more than it saved: it kept several half-verified fixes in
flight at once, and it meant no reviewer saw *any* fix until the whole batch
landed — so a wrong fix early got built on top of repeatedly and reviewed zero
times. One bug per PR means every fix is reviewed in isolation, immediately, and
against a diff that contains nothing else.

The measured worst case is **PR #334** — nominally a bugfix, actually eleven
leftover review findings batched into one PR: **21 rounds, 69 findings, 72%
self-inflicted (38 propagation + 12 wrong-fix), and no breaker fired.** That
is what batching produces, now with a number on it — and why a
"clean up the review findings" batch is named in *When NOT to use bugfix
mode* below: leftover findings from earlier PRs are N separate defects, each
owed its own classification and its own PR.

Use a **topic** slug, not a date (`…/bugfix-annual-plan-lookup`, not
`…/bugfix-jul26`) — with one bug per branch, a date collides the moment two bugs
land the same day. Create non-resettingly (fail rather than wipe existing work),
pick a disambiguated name on a clash, and **never** force/reset onto
`origin/main` to resolve one.

> **Exception — a preselected/assigned branch wins, but only while unclaimed.**
> If you were already invoked on a designated task branch (a preselected branch, a
> Codex cloud run, an assigned working branch, or a runner that disallows branch
> creation) and it has **no bug on it yet**, **stay on it** — do not create a
> fresh branch. The moment that branch carries a prior bug's pushed fix (its PR is
> open or merged), it is claimed the same as any other branch, and this exception
> no longer covers it — the next bug needs an unclaimed branch, per the fresh-branch
> step above. If the environment also disallows creating one (a runner that
> assigns exactly one branch), don't put the second bug on the first bug's
> branch to route around that — stop and ask David for a new assigned branch.

> **Dependent bugs are never stacked (David, 2026-08-20).** If a new bug's fix
> depends on an earlier fix whose PR is still open, **wait for the parent to
> merge** and branch from fresh `origin/main` as normal. Under the current
> close-out a ready PR merges within the hour, so the wait is short; and if the
> two fixes genuinely cannot be separated, they are one bug and ship in one PR.
> Stacking was retired because it bought little and cost a standing retarget
> obligation before every parent merge — this repo auto-deletes a branch when
> its PR merges, with no reliable window afterward, so a missed retarget
> orphaned the child.

### Disclosure check, before the workstream issue opens

Bugfix mode drops the plan and the plan-review loop, but not the
disclosure check that gates a workstream issue — the same one
applies here, for the same reason: an issue is treated as public whatever
the repository's visibility, and a bug report
can itself contain the same categories of sensitive content a plan can.
Before opening a workstream issue for the bug, run
[`workstream-tracking.md`](./workstream-tracking.md)'s disclosure check —
its canonical definition. If it fails, the bug does **not** get a public
issue — it gets a private draft Project item instead, and the agent says
so plainly rather than silently using the fast path a sensitive bug
doesn't get. This applies to every agent entering bugfix mode, not just
Claude's enactment of it.

### The tier is chosen after diagnosis, never at intake

The old design picked its ceremony level at intake, from the **symptom**. That is
the wrong moment with the wrong information: every risk that matters is a property
of the **fix** — what it touches, how many callers share it, whether it crosses
persisted state — and none of that is knowable until the cause is found.
"Simple-seeming" describes a bug report; it never described a blast radius.

**One thing is settled before the tiers: a display fix David asked for is
not a bug fix** and never enters this mode (*The display fix*, above). Its test
is read off the finished diff for the same reason the tier is.

So: **diagnose first, then classify, then fix.** **Check Tier C first** (below)
— **any** of its triggers (a behavior/product change; any *database* schema,
migration, or backfill work — not generated API-validation schemas, which are
a Q1 trigger, not this one; a design flaw rather than a defect; needing a new
abstraction; needing an external vendor) is Tier C regardless of whether the
change also trips a Q1/Q2 item; those triggers only decide Tier A vs. Tier B
*within* work that's already confirmed to be a bug fix, not before. Once Tier
C is ruled out on **all** of its grounds, run the checklist below. **If any
item trips, it is
Tier B.** With this list, Tier A is the exception — that is intended, not a
mis-calibration.

**Q1 — Where does the fix land?** Any of these subsystems → **Tier B**:
payments / auth / permissions / security headers; the async job queue, worker
lanes, or any enqueue helper; **generated API-validation schemas** (the codegen
allowlist trap — these are distinct from Tier C's *database* schema trigger
below; a fix confined to them is Q1 Tier B, not Tier C); **any subsystem this
repo's overlay marks sensitive** — a product's own rendering pipeline, its
source-of-truth layers, its domain engines; the overlay is where those are
named, because only that repo knows them; dev-infra and
build tooling (Vite/esbuild config, the dev supervisor, retry/reload paths, CI
workflows).

**Q2 — What shape is the fix?** Any of these → **Tier B**:

1. **Shared, not a leaf.** The edit lands in an exported symbol or a function with
   more than one caller — so its blast radius is every caller, not this one site.
2. **A predicate, default, or heuristic.** It changes *when* or *whether*
   something happens — a condition, a skip check, a fallback, a dedupe key — not
   just what value comes out. (See *Uniform default over a falsely-ambiguous
   space*, *Cost-skip heuristic*, *Dedupe key coalesces two distinct intents*.)
3. **Concurrency, ordering, retry, or async state.** Enqueue paths, job state
   transitions, races, retries, or anything whose correctness depends on two
   reads seeing the same state. This is the single densest cluster of real
   defects in this repo, and each took multiple review rounds to converge.
4. **Persisted or derived data.** It changes what gets written, the shape it's
   written in, or how a stored/derived value is read back — even with no
   migration.
5. **Generalized past the report.** You concluded the *mechanism* was wrong and
   widened the fix beyond the reported instance. Correct instinct (see
   *One-example bug fixes*) and a real risk in the same breath (see *Regex
   grammar rewrite reaches past a safe anchor*).
6. **Shaky diagnosis.** No deterministic reproduction, more than one plausible
   root cause, or this symptom has been "fixed" before. Uncertainty at diagnosis
   is the strongest single predictor that the fix is a guess. ("Fixed before"
   is knowable, not a memory test — the loop's step 1 history check is where
   it's answered.)
7. **The path had no pre-existing tests at all.** Not "this exact regression
   scenario wasn't covered" — by definition almost no escaped bug's precise
   scenario was covered, so that reading would send nearly every real fix to
   Tier B and makes the trigger meaningless. The observable boundary: before
   this fix, did the touched function/module have **any** test file
   exercising it, in any scenario? Zero prior coverage of the path itself
   (you're originating a suite, not extending one) fires this trigger; adding
   a missed case to an already-tested path does not.

### Tier A — contained fix

Fix + regression test + one commit + PR, with the bugfix oracle and blast-radius
note below. Verification lives in the PR body ("how to verify" steps), which is
the miniature UAT. No `## UAT` section.

### Tier B — elevated fix

Everything in Tier A, plus:

- **A real UAT section** (the PR body's `## UAT`,
  [`uat-doc-format.md`](../tests/uat-doc-format.md); a file under
  `docs/tests/UAT/` until 2026-10-21) — the acceptance script, written to
  the lane rules
  ([`uat-doc-format.md`](../tests/uat-doc-format.md#lanes-where-each-step-is-verified-david-2026-10-07):
  a screen fact is a machine-lane step — an assertion, or a `capture` read
  when only pixels hold it — and David's share is the judgement residue), so his product-verification net is restored for exactly the
  fixes that can reach past the reported symptom.
- **A Post-merge verification section in the PR body only when the fix
  genuinely needs one** — i.e. when something can only be verified in
  Replit's environment (live DB state, live config/data). Per
  [`../tests/test-run-contract.md`](../tests/test-run-contract.md), it is
  not a default; most bug fixes need none ("none needed" is the correct
  content), and a check that re-verifies what CI already gates is waste.
  The driving agent executes the section through the Replit connector at
  close-out (the standalone TEST_RUN file is retired, 2026-08-15).
- **The build tier the agent's own core names, for the fix itself** — for
  Claude, Opus (`claude-core.md`, *Model, cost, and routing*; David,
  2026-10-03: *"Now that Opus 5.5 is out, it's strong enough for any
  development work I think. We'll reserve Fable for planning and
  discussion."*). This line read "the strongest model tier available" until
  the machinery pin's strongest Claude became Fable, at which point it
  contradicted the core and the bugfix skill's "never starts on Fable"; it
  names no model itself because this file binds Codex too, which cannot
  choose a Claude model.

**Internal/infra-only exception on the UAT section.** The test is **whether the
fix has any product-visible behavior at all — not which Q1/Q2 trigger(s)
fired.** A CI-workflow or dev-supervisor fix routinely trips a Q2 shape
trigger too (a retry predicate, a dedupe condition) without gaining any
in-app surface, so gating the exception on "the only trigger was Q1" would
disqualify exactly the fixes it's meant to cover. If nothing about the fix is
product-visible, ship a written verification note in the PR body instead of
a click-through UAT section, regardless of how many or which triggers fired —
the same ship-the-UI-surface exception feature mode already grants pure
infra/refactor changes (see
[`../tests/TESTING.md`](../tests/TESTING.md) and
CLAUDE.md). A click-through script for a fix with no in-app surface to click
through is manufactured ceremony, not verification. The moment the fix also
touches anything product-visible — even indirectly, e.g. a codegen change
that alters generated API types the frontend consumes — the full UAT
applies.

### Tier C — this is not a bug fix; leave bugfix mode

Stop and tell David. Any of: the "fix" is a behavior change or a product
decision; diagnosis revealed a design flaw rather than a defect; or the fix
would need a new abstraction or an external vendor — these go to **feature
mode** (a scope he agrees, a plan, its approval).

**A *database* schema change, migration, or backfill is Tier C without
exception** — there is no size or scope of database schema change that stays
on bugfix mode's fast path. **"Schema" here means the persisted database
schema** (migrations, table structure) — not **generated API-validation
schemas**, which are Q1's own explicit Tier B trigger (the codegen allowlist
trap); a fix confined to
those stays Q1/Q2-governed, not Tier C, unless it *also* changes the database
schema, which puts it here on that separate basis. It always runs
[`../engineering/migrations-and-backfills.md`](../engineering/migrations-and-backfills.md)'s
ceremony (idempotency, observable counts, human-override preservation,
rollback for destructive ops). Whether it *also* needs a full approved plan
first is decided by **AGENTS.md's repo-wide planning standard** (for a
production-phase feature; a prototype-phase one never reaches this tier,
since the registry is read before bugfix mode is entered — *The prototype
phase, per feature*, above) — non-trivial
implementation work requires a plan via
[`.agents/PLANS.md`](../../.agents/PLANS.md) with David's own approval
before anything runs (a migration is outside his standing approval:
`agent-working-rules.md`, *The start test*, line 2) — **not** by product-visibility; a schema/data change
with zero product surface can still be structurally complex, hard to
reverse, and exactly what that standard exists to gate. So: a genuinely
**trivial**, well-scoped schema fix (`PLANS.md`'s own carve-out — e.g. a
single `ADD COLUMN IF NOT EXISTS` with no data transformation and no
behavior change) can run migration ceremony directly, on David's explicit
go-ahead; anything **non-trivial** — multiple steps, a data transformation,
any risk of irreversibility, anything you're not confident is simple — gets
a full plan and approval first, regardless of whether it has product
consequences. If genuinely unsure which side of trivial/non-trivial it's on,
treat it as non-trivial and ask rather than guess.

A trivial Tier C fix still has a bug behind it, so its PR body isn't "n/a — no
plan" either — the [PR template](../../.github/pull_request_template.md) has a
dedicated Tier C block (tier, symptom, root cause, why it's trivial, David's
go-ahead, the migration-ceremony checklist) distinct from both the feature-mode
oracle and the Tier A/B bugfix oracle below.

### Per bug — the loop

1. **Reproduce and find the root cause.** Name the mechanism, not the
   instance. **Check the history first**:
   [`known-failure-patterns.md`](./known-failure-patterns.md) and a quick
   search of merged PRs for the symptom — a match can shortcut the
   diagnosis, and this check is also what makes Q2's "fixed before"
   trigger knowable rather than a memory test.

   **Some root causes are not in the repo, and that evidence belongs to this
   step.** When the diagnosis turns on what the running system actually
   *contains* rather than what the code does — which inputs actually trigger
   it, what live data or config actually looks like, what the server actually
   logged — gathering that is part of step 1, not something to do after
   classifying. Both the tier and the blast radius are downstream of those
   answers, so classifying first means classifying on a guess and re-tiering
   when the evidence lands. **What each agent can reach differs** — Replit
   reads the live environment directly, and Claude Code's enactment (which
   source answers which question, and how to drive the connector so the answer
   is evidence rather than an agent's account of itself) is
   [`live-diagnosis.md`](../../.claude/skills/bugfix/live-diagnosis.md) — but
   the ordering is the same for everyone: if the classification depends on
   live state, establish the live state first.
2. **Classify** against the checklist above. State the tier and the reason.
3. **Write the regression test first** — a test that **fails on current code
   because of this bug**. This is the difference between fixing a bug once and
   fixing it forever, and it must prove the **general invariant** with negative
   cases, not just the reported input (see *One-example bug fixes*).
4. **Make the smallest correct fix** and confirm the new test passes.
5. **Establish the blast radius — oracle-backed, not recalled.** What else
   calls this code, shares this path, or depends on this behavior? This is
   the affected-surface inventory (above) at bug scale: name the pattern
   (the function, the table, the shape of derivation the bug lives in), write
   the tracked-set/callers-search that finds every site matching it, and state
   what it found — not a memory of "what calls this." Where the map is
   adopted and enabled, the callers of a TypeScript declaration come from its
   symbol query beside that search
   ([`agents-core.md`](../../.agents/core/agents-core.md), *Query the
   structure before you change it*). Regression tests pin
   the fixed behavior; they say nothing about the neighbors, which is exactly
   where a small-looking fix does its damage, and "I checked the obvious
   callers" is exactly the gap a mechanical search closes for free.
6. **Verify — scoped by step 5, not by the diff (David, 2026-08-09).** The
   touched tests + typecheck (see
   [`../tests/TESTING.md`](../tests/TESTING.md)), **plus the
   test suites of the neighbors the blast radius named** — the callers and
   shared-path dependents step 5 identified. A fix that breaks a neighbor
   is the exact failure the bugfix oracle warns about, and step 5's output
   is the checklist for detecting it; establishing a blast radius and then
   not running its tests checks the diff against itself. A fix that breaks
   the build doesn't get committed.
7. **One focused commit** — fix + its regression test together, message naming the
   bug and the fix.
8. **Open the PR** with the applicable oracle — the Tier A/B oracle below for a
   Tier A/B fix, or the dedicated Tier C block described above for a trivial
   schema fix — plus the `Oracle source:` line naming the tier
   ([`claude-core.md` Pull requests rule 4](../../.agents/core/claude-core.md#pull-requests)),
   and engage the review under the write-gate rule.
9. **At close, harvest what generalizes (David, 2026-08-09).** A root cause
   that reaches past this one bug is captured before the workstream closes:
   a [`known-failure-patterns.md`](./known-failure-patterns.md) entry, a
   CI-guard candidate (the standing recurring-failure-patterns rule), or a
   one-line `/document` nudge to David. Tier A fixes especially — with no
   plan and no UAT section, the merge is the only moment their learning exists
   anywhere but the diff.

> **Narrow carve-out on step 3:** if a fix is genuinely untestable at reasonable
> cost (a pure visual/CSS tweak with no assertable behavior, in this mode
> because it failed the display-fix test — a shared style, say), the regression test
> may be skipped — but say so explicitly in the commit message and the PR body
> ("no regression test: <why>"), so the exception is always visible, never silent.
> "The test is annoying to write" does not qualify; a tokenizer, API, data, logic,
> or concurrency bug always gets its test.

### The bugfix oracle: what the PR body must carry

A diff can be internally sound and still be the wrong fix — it can make the
reported symptom disappear while breaking an adjacent behavior nobody wrote down.
Feature mode solves this by pasting the approved plan into the PR body as the
reviewer's oracle. **A bug fix has no plan, so it needs its own oracle** — and
"n/a — no plan" leaves the reviewer checking the diff against nothing but itself.
That oracle is also the plan for *A reversible choice proceeds on the
recommendation* ([`agent-working-rules.md`](agent-working-rules.md#a-reversible-choice-proceeds-on-the-recommendation-david-2026-10-10);
David, 2026-10-11): a reversible technical choice inside a Tier A or B fix
proceeds on the agent's recommendation and is listed under the PR body's
**Decisions taken on my recommendation**, like any PR's — under the canonical
disclosure check like every record of one (`workstream-tracking.md`,
*Sensitive / disclosure-carve-out workstreams*), and never the regression test
of step 3 above, which only that step's carve-out can waive.

**This section covers the Tier A/B oracle.** A trivial Tier C schema fix uses a
different, dedicated block (symptom, root cause, why it's trivial, David's
go-ahead, the migration-ceremony checklist) — see *Tier C* below; it has none of
the fields in the table that follows.

The feature oracle's fields map onto a Tier A/B fix directly:

| Feature mode | Bugfix mode |
|---|---|
| Product intent | **Reported symptom** — David's report, quoted verbatim |
| *(implicit in the plan)* | **Intended correct behavior** — what right looks like |
| Must not change | **Must not change** — the adjacent behaviors sharing this path |
| Settled decisions | **Root cause** — the mechanism, in one or two lines |

Plus **Blast radius** (from step 5), and the fix tier. The **letter** goes on
the body's `Oracle source:` line
([`claude-core.md` Pull requests rule 4](../../.agents/core/claude-core.md#pull-requests));
the **reason** is `**Tier rationale:**`, a required prose field, because a
reviewer challenges a mis-tiering by arguing with the reason and a bare letter
gives them nothing to argue with. It is **required for Tier A as much as Tier
B.** A is the classification reviewers most need to be able to challenge, so
"A (contained)" alone is not enough: name the Q1/Q2 items you checked and
ruled out (written "tier check 1" and "tier check 2" in the PR body and
anything else David reads: `Q1`, `Q2` there are his question IDs,
`claude-core.md`, interaction rule 4), not just the ones that would have fired. A bare tier letter with no
reasoning is a mis-tiering risk whether or not the letter turns out to be
right.

This is cheap to write and it is what lets a reviewer ask the two questions that
matter most on a fix: *is this the root cause or a symptom-level patch?* and *did
this miss a caller?*

**What bugfix mode turns OFF:**
- No plan file, no pre-plan ceremony, no plan-review loop.
- No forced "ship a new UI surface" gate for a pure fix (include UI only if the fix
  genuinely needs it to be testable).
- No UAT section and no post-merge verification checks on **Tier A**. On
  **Tier B**, a UAT ships only if the fix has product-visible behavior (a
  written verification note otherwise — see the internal/infra-only
  exception above), and the PR-body verification section gets real content
  only when something truly needs Replit's environment.

**What it KEEPS (non-negotiable):**
- **Pause-and-ask on real ambiguity.** If a "bug" is actually a behavior change in
  disguise, or the correct behavior is genuinely unclear, **stop and ask** — that's
  Tier C, not a fix.
- **Root cause over symptom**, and a regression test proving the general invariant.
- **Verify before committing.**
- **Source-of-truth discipline** (don't silently overwrite human decisions, don't
  create a duplicate source of truth) — see
  [`known-failure-patterns.md`](./known-failure-patterns.md).
- **Squash-merge / never-force-push discipline.**
- **Bot-review engagement under the write-gate rule** once a PR is open —
  including re-review of every fix round, since a push does not reliably re-trigger a
  reviewer and reactive fix code is where subtle mistakes hide. Code review is
  the highest-yield net this repo has: several entries in
  [`known-failure-patterns.md`](./known-failure-patterns.md) were caught by
  review *after* the shipped tests passed.

## How each agent enters / exits a mode

**The ceremony in force is always visible before code moves — announced or
declared, never silent.** (Changed 2026-08-09; this line previously read
"always David's explicit choice — never inferred." The invariant that
mattered was never the pre-declaration: it was that David always knows which
contract is in force and can veto it. The routed design preserves that via
the announcement, and the real misclassification guards — tier-after-
diagnosis, Tier C's exit, pause-and-ask — never depended on how the mode
was entered. Rationale in [`decisions.md`](./decisions.md).)

- **Every agent, first: a question of David's is not a work request.** "Why
  is this broken?" gets the cause and "Can you add X?" gets whether and how,
  then "Should I …?"; no mode is entered until he says go
  ([`agent-working-rules.md`](./agent-working-rules.md#a-question-is-answered-then-it-waits-david-2026-12-29),
  *A question is answered, then it waits*).
- **Claude Code** classifies each work request by its shape: clearly
  bugfix-shaped (already-agreed behavior is broken, observable symptom) →
  the bugfix workflow, entered with a **one-line announcement** that is
  David's veto surface; clearly feature-shaped ("let's build / add /
  change X") → feature mode, as that phrasing always has; genuinely
  ambiguous → the lighter mode on the recommendation, announced in the one
  line that is his veto surface (David, 2026-10-21; until then one numbered
  question) — unless the ambiguity is whether behaviour changes, which is
  product intent and still asks. Before either, a change David asks for
  to how one screen looks or reads is checked against *The display fix*,
  above, and one that passes enters no mode. Before that, the consumer's
  *Feature phases* registry: a request about a feature David has declared
  prototype phase, bug-shaped or not, goes to the `prototype` skill — a
  first version through the planning loop, a later one with none unless
  David asks (*The prototype phase, per feature*, above). `/bugfix` remains an **explicit
  override** that forces the light path. Classification is **per-request**
  — no sticky mode state, no exit phrases.
- **Codex** has no auto-triggering skill system, so the signal stays **in
  David's prompt**. David starts a request with, e.g., **"Bugfix mode:"**
  (lightweight fix) or **"Regular mode:"** / **"Feature mode:"** (full
  workflow, plan first). Codex reads *this doc* via `AGENTS.md` and applies
  the matching workflow. Absent an explicit signal, Codex is in **feature
  mode** (the default) and follows the plan-before-implementation rule; a
  declared mode governs its thread until David changes it. Before any mode,
  whatever the prompt's prefix, the consumer's *Feature phases* registry is
  read: a request about a feature David has declared prototype phase goes to
  the `prototype` skill — a first version through the planning loop, a later
  one as its next version with no plan and no bugfix unless David asks for
  the loop (*The prototype phase, per feature*, above).
  - *Optional:* if a given Codex setup supports custom prompt files (e.g. a
    `/bugfix` prompt), point that prompt at this doc — it doesn't change the
    contract, just the trigger.

**Misrouting protection is entry-independent:** however a request reached the
bugfix path — routed, `/bugfix`-forced, or prefix-declared — if it looks like
**building or changing product functionality** (a feature, a behavior
change), or diagnosis reveals **any *database* schema change, migration, or
backfill** (Tier C without exception, regardless of product consequence —
not generated API-validation schemas, which stay Q1 Tier B — see *Tier C*
above), **do not silently treat it as a fix** — **ask** whether it should
take the feature workflow, or (for a genuinely trivial database schema fix)
proceed straight to migration ceremony per Tier C — or, when the registry
says the feature is in prototype phase, go to the `prototype` skill: its
first version plans there, and after that no mode at all (*The prototype
phase, per feature*, above). Guessing wrong is
expensive in both directions (skipping a plan a feature or a non-trivial
schema change needed, or piling ceremony onto a one-line fix), and the
confirm costs one question — the ask here is Tier C's and the irreversible
list's, a behaviour change or a schema change the diagnosis has found, not
the mode choice, which the entry rule above takes on the recommendation.

## When NOT to use bugfix mode

Features, behavior changes, **any *database* schema change, migration, or
backfill** (Tier C without exception — see above; not gated on product
consequence; not generated API-validation schemas, which stay Q1 Tier B), or
anything where David needs to verify intent — that's **feature mode**, or for a
trivial database schema fix, migration ceremony run directly per Tier C, or
for a feature the registry lists in prototype phase, the `prototype` skill
(*The prototype phase, per feature*, above). Don't
use bugfix mode to sneak a feature through the lightweight path. **And a
"clean up the review findings" batch is not a bug fix (David, 2026-08-09):**
N leftover findings are N defects, and batching them recreates exactly what
one-bug-per-PR banned — PR #334 above is the measured cost. When unsure
which it is, **treat them as N bugs and say so** (David, 2026-10-21; until
then, ask).
