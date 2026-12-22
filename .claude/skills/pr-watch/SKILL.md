---
name: pr-watch
description: Use after opening or being re-engaged on any PR, and whenever a github-webhook-activity event arrives for a watched PR. Implementation PRs only (an acceptance PR, under the acceptance lock, is one) — plan review runs in-session and opens no PR.
---

<!-- SYNCED FROM KITT — do not edit in a consumer repo. Local edits are overwritten by the next sync and their reasoning is lost; change KITT instead. -->

# Watching the PRs I open

**Not a prototype-phase PR.** It merges in the same turn it opens (or, on a
`prototype/<feature>` branch, there is no PR; on `main` its body carries
`Review class: prototype` for the review gate, `claude-core.md`, *Shared
judgement on a review round*), so nothing here fires for it:
no subscription, no labels, no rounds. **Nor one of the phase's one-line
registry PRs** — at a prototype's start under the branch regime, at its flip
and at its abandonment — which are Trivial by David's phase declaration,
carry `Refs #N` rather than `Workstream: #N`, carry `Review class: registry`
for the review gate, and own no lifecycle: no subscription, no labels. The
rule is working-modes.md, *The prototype phase, per feature*.

Budget cadence, receipt shapes, snapshot recipes, round-count recovery and
adjudicator dispatch are gone, with the scripts they drove; none is rebuilt.
The two assessments are step 3; neither of them binds, save that a purely
technical disagreement surviving the round is settled Astra's way
(`claude-core.md`, *Shared judgement on a review round*, item 4), and what
happens next is the action step 6 states. Every PR opens non-draft with its `## UAT`
section in the body (`uat-doc-format.md`). The class-level sweep
(`claude-core.md`, review rule 5 and *Shared judgement* item 6) is enacted
here, in step 5. A
step below that reads thin is thin on purpose.

**Two classes do not run this loop** (the rule is in `claude-core.md`, *Two
classes and a phase that leave the loop*). I still subscribe to them (step
1) — except the phase's registry PRs, top of this file — and every Codex
thread is still resolved, because the ruleset requires it.

- **Trivial**, declared by David alone — save a display fix he asked for,
  which I classify against the test in `working-modes.md`, *The display fix*,
  and which is Trivial by his standing declaration: no review requested of anyone. Read
  Codex's automatic pass for a P1 only; a P1 I judge and report — fixed in a
  named commit, or merged with the reason in the merge report, or on a display
  fix fixed forward in a new PR — except on a
  phase registry PR, where the pass is read for nothing, P1s included
  (`working-modes.md`, *The prototype phase, per feature*). A sync PR
  delivering KITT's payload is Trivial by his standing declaration
  (`working-modes.md`, *Trivial*; the `sync-fleet` skill). Its body carries
  `Review class: trivial` or `Review class: sync` on a line of its own, or
  the review gate fails it (`claude-core.md`, *Shared judgement on a review
  round*). Resolve each thread with one line citing his ruling — for a
  display fix, the standing declaration — then merge on green CI, once that
  automatic pass has returned (a registry PR does not wait for it). **A
  display fix does not wait for it either**: GitHub's auto-merge (squash) is
  enabled when its PR opens, or I merge on the CI wake where the repository does
  not allow auto-merge; the pass is read when it lands and a P1 is fixed
  forward in a new PR (`working-modes.md`, *The display fix*); the
  subscription stays on until that pass is read. It arms no 15-minute
  check-in.
- **Documentation**: one pass, `review-proxy.mjs --documentation --round 1`,
  with the Fable assessor dispatched on the same package (`--prompt-only
  --source fable`). Wait for Codex's automatic pass first — its review-summary
  row reading **Completed**; a draft is reviewed only once marked ready — and
  pass its inline findings as `--findings-file` (step 3's findings shape), so
  both assessors weigh them, or `--codex-clean` when it reported Completed with
  none. The script refuses a pass given neither. It never proceeds without
  that pass: a pass still Running at its 15-minute check-in gets the one
  bare re-request, and a second stall is the outage in *One standing stop*,
  below (step 6, *A stalled pass*). The range is derived from where the
  reviewed commit left `main`; nothing is typed. **The oracle file is the
  decision the prose records, quoted** — David's words, or the issue or
  merged PR where the rule changed — so a docs sweep needs no new agreement
  from David, and step 3's 🛑 on a missing oracle applies only when no such
  decision can be quoted. Both assessments are posted verbatim (step 3's
  mechanics, using its documentation render command, with the same
  `--findings-file` or `--codex-clean`). I write one batch, answer each Codex
  thread as review rule 6 answers any finding — fixed in a named commit, or
  declined with the reason and the assessment it rests on — resolve it, and
  merge on green CI. No second pass. The merge report says what the batch
  changed, in my words.

## The loop

1. **Subscribe, immediately, on whatever tier the session is on.** There is
   no model gate and no tier gate. An open PR I created and am not yet
   watching gets subscribed the moment I notice it, without David re-asking.

   **Three exceptions, and none is optional.** A prototype-phase PR is never
   subscribed, and neither is one of the phase's one-line registry PRs (top
   of this file). And a `/document` harvest PR is subscribed only at step 5 of
   [`documentation-workflow.md`](../../../docs/ai-context/documentation-workflow.md),
   after the workstream issue exists and the PR body's `Workstream:` line
   points at it. Subscribing performs label writes, so subscribing early
   labels an untracked draft against a missing or wrong issue.

2. **Read live PR state on every event.** One batched `pull_request_read`:
   threads, CI, latest commits. **Never judge a webhook event from its text
   alone** — webhooks lag, drop CI successes and arrive out of order, so
   silence is never "all clear". An echo of my own comment still gets the
   silent live-state check and produces no output on either surface.

3. **Get two independent assessments, then decide.** Every round that returns
   findings, before anything is written for them, on every tier. The rule is
   `claude-core.md`'s *Shared judgement on a review round*; what is here is how
   it runs. What ends the loop is my judgement from the two assessments, under
   the write-gate and the ship gate — never a count: the two-review limit is
   retired ([`working-modes.md`](../../../docs/ai-context/working-modes.md#the-two-review-limit-on-autonomous-iteration-david-2026-09-19)
   keeps the record) — and step 4 below is where that judgement is made. The
   write-gate rule
   ([`working-modes.md`](../../../docs/ai-context/working-modes.md#the-write-gate-rule-code-written-is-code-reviewed-david-2026-08-22))
   answers the other question — which heads must be reviewed, so that no
   commit merges unreviewed — and every step below serves both.

   **The review gate checks this from GitHub's record**: its `Review gate`
   status fails while a findings round lacks either assessment of the
   reviewed commit. Both assessments are posted before the first push of
   anything — a fix, a base merge, an unrelated commit — and the gate does
   not hold me to that: a push that lands before them anyway (a race with a
   review that arrived seconds earlier, or a mistake) is listed on the gate's
   run summary as a note, not a failure, and I disclose it in that round's
   `review-action` block (step 3.6). A failed gate is read on its run's
   summary: a missing assessment is posted, which re-runs it; David's waiver
   is asked for, as a 🛑, only when the assessors genuinely cannot run
   (`claude-core.md`, *Shared judgement on a review round*). A failure on the
   acceptance lock — a locked test changed without both agreements, stale or
   missing evidence, an undelivered increment — is answered as its summary
   says, and no waiver opens it (`planning-contract.md`, section 9).

   **The oracle comes first, and it is agreed with David before round 1.** It
   is the outcome he agreed the work should achieve — an approved plan, an
   issue discussion, or an explicit request — recorded where it can be quoted,
   normally a comment on the workstream issue; for a plan that failed the
   disclosure check, the oracle file is the full text from the private item,
   and the assessors' brief keeps their posted quotes and paraphrases to the
   sanitized copy (`review-proxy.md`). That item is write-only to me, so a
   session that does not already hold the text asks David to paste it — a
   🛑, since the round cannot run without it — and writes it to the
   scratchpad, never the repository (`workstream-tracking.md`). **Such a PR
   is also assessed when its round comes back clean**, once before merge
   (`claude-core.md`, *Internal tooling: what is downstream*). **No script
   mode runs that assessment yet** (KITT #206), and the documentation mode is
   not a substitute: it declares the Documentation class and applies its
   rubric to code. Until the mode exists, such a PR's clean round is a 👀 FYI
   to David saying the assessment it is owed cannot run, and I decide how it
   proceeds on my recommendation and report it. `assessmentBrief` refuses
   without one. **Reaching round 1 with no agreed oracle is a 🛑 to David, not
   a package I write myself.**

   **The six sub-steps** — collect the findings (3.1), write the oracle and
   history files (3.2), dispatch both assessors on one package (3.3), post
   both verbatim (3.4), decide and say so (3.5), and state the next action in
   a `review-action` block (3.6) — are [`assessments.md`](assessments.md).
   **Read it when a round returns findings, before anything is written for
   them.**

4. **Decide what is worth writing, then batch the fixes.** No count ends
   iteration and no round sends findings to David: the two-review limit, its
   three-question shortfall exit, its ask-to-reopen and the review-loop PR's
   hand triage are all retired. What decides, every round, is the judgement
   from both assessments under the Worth rule and the ship gate: once both
   say the oracle is met, a finding is a recorded gap unless it is a
   regression or reaches outside this pull request. From the second review
   on, record-the-gap is the ordinary answer, and a further batch is written
   when the judgement says it is worth it, with the merge report saying what
   was recorded and why. A corrected head that still violates an agreed
   requirement or fails a required check does not merge: I fix it or cut it,
   and report. What goes to David is only what step 3.5 names — intended
   behaviour, an accepted user-facing shortfall, where no settled decision
   already covers them and the question test makes them his
   (`agent-working-rules.md`, *Which question is his*) — and the review gate's waiver when the assessors
   cannot run (step 3, above), and a
   change to the review loop is judged like any other. The usual outcome is
   **recorded gaps and follow-up issues**, and the pull request goes to
   close-out like any other. **A follow-up issue is filed with its labels**:
     `gap` and the workstream's `mode:`, and **no `queue:` label** — so it
     stays out of `/next` until it has been triaged; a recorded gap is not a
     candidate for work before that. The triage is `/maintenance` step 9's,
     applied on my recommendation and reported there; that step finds every
     gap by its `gap` label, which is why the missing `queue:` label cannot
     lose one. If the finding's consequence argues for sooner, that case goes
     in the body for step 9 to propose; a user-facing consequence he has not
     accepted is his under step 3.5 and never reaches this sentence. The
     label is in the shared vocabulary
     ([`workstream-tracking.md`](../../../docs/ai-context/workstream-tracking.md));
     GitHub does not create a label on first use, so a consumer creates
     `gap` by hand once, like every other label the vocabulary names.

   - **Everything being written for goes in one push**, with
     the repo's own fast checks run first: lint, format, typecheck, the
     changed suites. One validated push beats three speculative ones, because
     each push costs a full round.

5. **Reply to every finding and resolve its thread**, right after posting that
   reply, never in a batch, and never as a standalone summary comment in place
   of per-thread replies. The shape is `claude-core.md` review-loop rule 6's; what follows
   is how it is carried out:

   - **The sweep is class-level, always.** A fix closes the class the finding
     belongs to, not the line the reviewer happened to land on, and a decline
     answers the consequence that class reaches at its worst. **Prose that
     sounds thorough is not a check that ran.**

   - **Where a command settles the question, it runs before the reply is
     written** and its real output is transcribed. Where the class is design
     judgement or naming preference and no command can enumerate it, the reply
     says so rather than going silent. **Neither is a fixed four-line form**:
     declining must not be more burdensome to write than fixing.

   - **The prose is held to the same bar as any evidence.** A sentence
     asserting a fact about the code — that an edit applied, that a flag
     exists, that a class has no other member — is a load-bearing claim under
     `claude-core.md`'s *A load-bearing claim is quoted, or it is marked
     unverified*: it quotes what was read, or it carries `unable to verify:`.

   - **A decline is recorded, not just replied to**: a row in the PR body's
     **Recorded gaps** table naming what ships unfixed and why, so the final
     round and David can see it in one place rather than inside a resolved
     thread nobody re-reads. The body's **Decisions taken on my
     recommendation** section is the same device for the reversible choices
     the build proceeded on without asking (`claude-core.md`, *A reversible
     choice proceeds*); a round that adds one adds a line there, under the
     canonical disclosure check like every record of one
     (`workstream-tracking.md`, *Sensitive / disclosure-carve-out workstreams*).

6. **Re-request review on the actual head.**

   - **Every changed head gets its review; an unchanged one never gets a
     second.** A prose-only push is a changed head and is reviewed like any
     other. What is refused is re-requesting on a head already reviewed as it
     stands, to get a different answer; a stalled pass reviewed nothing, so
     its re-request is not one (*A stalled pass*, below).
   - **No review is the last one by number**: the second review is where
     record-the-gap becomes the ordinary answer, and a further batch is
     written when the judgement says it is worth it. Only a changed head gets
     a review, so by the time a head exists here it is always reviewable.
   - **Pre-registered flip conditions, in the request itself.** Name, before
     the round runs, what would stop the loop. **Each names an OBSERVABLE,
     never a judgement** — something read off the round ("a silent omission",
     "more findings than the last round"), not something I decide in the
     moment having just read the finding ("needs a new concept"). The second
     kind does not fire. **A condition I have to interpret is one I will
     reinterpret.**
   - **One line naming what the round costs and what it protects**, in the same
     comment, before it runs. The bill is **conditional and the condition is
     the findings**: two assessments at roughly a hundred and fifty thousand
     tokens each **only if the round returns findings**, since step 3
     dispatches neither on a clean round — save the one clean round of a PR
     whose plan took the private path, which step 3 assesses anyway; and my
     own turns either way. Then what is downstream if this round finds nothing.
     When that reads "a sentence in a comment two agents read", the
     disproportion is legible to both of us *before* it is spent rather than
     after. The token counts are already reported to me on every dispatch;
     this is putting them beside what they bought, not building a ledger.
   - **A fix I would only write because a round is already being written is
     not written.** Sunk cost is not a reason: the round already happening does
     not make the next one free, it causes it — and a fix written owes a round.
   - **Name the branch head, never a specific SHA.** Codex reviews the head at
     the moment it runs, not the SHA it was told, and the commit it names is
     what binds — read as `claude-core.md`, *Close-out is mine, end to end*,
     reads returning (a findings review with no `**Reviewed commit:**` line
     names its commit by GitHub's `commit_id`).
   - **The re-request says what to reconcile.** A bare trigger on a fix round
     invites a review of just the new commits, so the round context names which
     findings it was meant to close and asks for each to be confirmed resolved
     in the code, not merely responded to.
   - **The trigger comment carries no prose of mine** — the defanged trigger
     `atC0dex r3view` and nothing else (`claude-core.md` interaction rule 11).
     Round context and flip conditions go in a separate defanged comment posted
     just before it.
   - **A stalled pass: check in at 15 minutes, re-request once, then it is
     an outage** (the rule is `claude-core.md`, *Waiting, and scheduled
     check-ins* item 4). In the turn a review is requested — the trigger
     posted, or the PR opened or marked ready, which requests the automatic
     pass (never on a display fix, which does not wait for it) — arm `send_later`
     with `delay_minutes: 15`, naming the PR, the head
     SHA and "Codex code review pending". On the wake, a named SHA that is no
     longer the head is a silent no-op — the push's request armed the head's
     own wake. Otherwise one `get_comments` and one `get_reviews`: the pass has
     returned (`claude-core.md`, *Close-out is mine, end to end*) if a
     `chatgpt-codex-connector[bot]` PR comment carries `**Reviewed commit:**`
     for the head (a clean pass, *"Didn't find any major issues"*), or a
     connector review names the head — by that line, or, where the review
     carries none, by its `commit_id` — or the review-summary comment (`<!--
     codex-pull-request-review-summary -->`) has its 📝 **Code Review** row
     reading **Completed** against the head's short SHA — the hidden
     `codex-review-state:v1` block says the same as `"status":"completed"`.
     Returned is a silent no-op. Anything else — the row reading **Running**,
     no row, or a row for an older commit — is a stall: post the bare
     trigger `atC0dex r3view` at once, with no round-context comment, and arm
     another 15-minute `send_later`. A second stall on the same head is the
     outage below; a push in between makes it a new head and a first stall.
     The security review's row is not read for this. 15 minutes is about
     twice the longest measured pass (7.8 minutes); re-measure if the longest
     pass seen nears 15.
   - **Verify CI on the SHA that is actually HEAD**, not the one last looked
     at. `get_check_runs` returning `total_count: 0` means checks have not
     reported yet, which is not green and must never be reported as green.

7. **No build report.** It is on demand only: the `buildreport` skill, when
   David types `/buildreport` (David, 2026-11-25). Nothing here dispatches it.

8. **Merge, sync, report**, per `claude-core.md`'s *Close-out is mine, end to
   end*, with the `close-out` skill loaded for each step's mechanics: re-verify live state with a fresh `pull_request_read` — not cached
   green, and under the acceptance lock the gate's base lock against `main`'s
   (`close-out` step 1) — then, for each `scripted` step in the body's `## UAT` section,
   make sure its output is recorded on the PR at this head, running and
   posting any that is missing in the shape `pr-docs` gives (a proof that
   fails here is a defect found before the merge, handled like any other),
   then squash-merge (a display fix's PR is auto-merged on green CI instead, or
   merged on the CI wake where the repository does not allow auto-merge, and
   its merge event starts what follows: `working-modes.md`, *The display fix*), sync the Repl and execute the Post-merge verification
   section in one request and verify both in one read (close-out steps 3 and 4;
   a step that would start a paid AI run
   under David's paid-run rule — a ceiling set before it starts, a 🛑 stop for a run whose worst case is $10 or more or a task past $10, and asking first past $100 a calendar month across every product (`uat-doc-format.md`, *Lanes*)), post the harvest-notes comment, and send
   the merge report with both SHAs, the latitude line, the PR's **Decisions
   taken on my recommendation** entries, the UAT handoff and, last, its
   plain-English summary — on the `✅ **PLAN DONE** —` line when this merge
   finished the approved work (`claude-core.md`, *A reversible choice proceeds, and every hand-back says what it did*, rule 2; under the acceptance lock, not while any item is `pending`). In KITT, finished work whose merges
   changed `core/` runs `sync-fleet` before that line is written (KITT's
   `CLAUDE.md`, *Delivering the payload*), and the `archive` skill's check
   runs after it, before the line (*When it runs*); a UAT owed starts
   `/uat` instead, and the line waits for that run's end.
   **No readiness receipt is minted or quoted** (`pr-ready.mjs` is gone); the three-item bar is read
   by eye.

## One standing stop

**A Codex code-review outage is a FULL STOP**, not the security-review
usage-limit bounce. A pass that stalls twice on the same head is one (step
6, *A stalled pass*). Stop building, tell David as a 🛑 with a push
notification, say which PRs are blocked and in what state, and wait. A
Documentation-class PR still waiting on Codex's automatic pass is one of
them; a prototype-phase PR owes Codex nothing and is not, and neither is a
display fix, which never waited for the pass (`claude-core.md`, *Close-out*;
`working-modes.md`, *The display fix*).

## Keeping the workstream issue's labels current

Every stage and `waiting:` transition of the workstream issue, its phased
parent and anything this PR completes or unblocks is
[`labels.md`](labels.md). **Read it at each transition: the PR opening, a
round starting or returning, the close-out bar met, the merge.**

## Detail moved from the core contract (KITT #363)

`claude-core.md` states each review-loop rule and points here; these are
the passages it no longer carries, verbatim from `git show 76f3c99:core/.agents/core/claude-core.md`
(section names in *italics* are that file's) save where a later rule change
was carried into them, as item 4 of *Shared judgement* was on 2026-12-21. Where this text and the
core disagree, the core wins (and, for the exempt classes, `working-modes.md`,
which the core defers to).

### The exempt classes, enacted


- **Trivial: only David declares it**, in words, for that change; I never
  assign it, and the PR body quotes him. His phase declaration for a feature
  is that declaration for the one-line registry PR recording it, and a sync
  PR delivering KITT's payload is Trivial by his standing declaration
  (`working-modes.md`, *Trivial*). The body carries the line the review gate
  reads — `Review class: trivial`, `sync` or `registry`, on a line of its own.
  I request no review and merge on green CI; a stalled automatic pass still
  gets its one bare re-request (*Waiting, and scheduled check-ins*, item 4).
  Codex's automatic pass is read for one thing: **a P1, which I judge and
  report** — fixed in a named commit, or merged with the reason in the merge
  report — **except on a phase registry PR, where it is read for nothing**,
  P1s included. Each Codex thread is resolved with one line citing his
  ruling. **A display fix he asked for is the one I
  classify**: a change of one of the six types in `working-modes.md`, *The
  display fix* — rewording, static text or image added or removed, a section
  moved, one element restyled, a static image swapped, a fixed link
  repointed — that passes all five lines there, read off the finished diff,
  is Trivial by his standing declaration, whether he asked in a UAT run or
  in chat. I write it in the session he asked, one PR per run or request; a
  move or a restyle I open at phone and desktop width first; a doubt on any
  line sends it to the mode it would have taken.
- **Documentation: one Astra and Fable pass, with Codex's automatic pass as
  one input.** For prose: contracts, skills, memory notes, docs sweeps,
  harvests, Manual chapters. `review-proxy.mjs --documentation`, the oracle
  being **the decision the prose records, quoted**, and Codex's automatic
  findings passed as `--findings-file` (or `--codex-clean`) once that pass
  reports Completed — never without it: a pass still Running at its 15-minute
  check-in gets one bare re-request, and a second stall is an outage
  (*Waiting, and scheduled check-ins*, item 4). No other Codex round. One
  batch, merge on green CI, and the merge report says in my words what the
  batch changed.
  Each Codex thread is answered like any finding — fixed in a named commit,
  or declined with the reason — and resolved.
- **Neither covers** a script, a check, CI, a setting, a permission, an agent
  role's definition, latitude for me, or the review loop itself — unless David
  declares that change Trivial or a standing declaration covers it
  (`working-modes.md`, *Trivial*).

### The ship gate

**Both assessments open by answering one question: is the oracle met at this
head, yes or no. Once both say yes, the default flips** — findings become
recorded gaps unless it would make the oracle *false* (a regression), or its
blast radius reaches outside this pull request. I execute that flip; I do not
judge it alone.

- **Reach across future pull requests can keep the gate from ending a loop
  early**, and that is all it does.
- **On a PR that changes the review loop itself, the gate cannot end the loop
  alone**: every finding reaches outside the PR, since the artifact is the
  loop every future PR runs. There the Worth rule does the work, and a loop
  that runs on past a `yes` says so. **Such a PR's findings are mine to
  decide like any other's.** The autonomy is for product-facing builds; if
  harness work of this shape stops being rare, that is what to bring back to
  David, not a reason to widen the autonomy.
- **The question is yes/no against text agreed before the loop began.**
  "Would this change what a reader does?" cannot do the job — every finding
  can be argued that way.
- **One rationalisation is named and banned**: a fix worth doing *only
  because a round is already being written* is not worth its own round — and
  since it causes one, it is not worth doing. Sunk cost is not a reason to
  write.
- **A round that returns findings is the unit of spend**, whatever finding it
  returns: two assessments plus my turns to package, post, reply and resolve.
  **A clean round is not that bill** (save the one clean round of a PR whose
  plan took the private path, assessed regardless): no assessor is dispatched
  when there is nothing to assess, so its cost is my turns, and stating it otherwise overstates the
  commonest way a loop ends. Every artifact I read into context is
  re-billed on every later turn, so **artifacts bound for GitHub are not read
  into my context when a hand-back summary decides the question**, and **a
  review request states what the round will cost and what it protects, in
  one line, before it runs** — the token counts already reported to me, put
  beside what they protect. No ledger, no receipts. A clean review leaves
  nothing for David to interpret.


### Internal tooling

Harvests get no harvest ceremony. The tier supplies the consequence side,
never the answer: internal tooling's failure mode is wrongly-blocking, which
announces itself, and `main`'s real protection is GitHub's server-side
rulesets.

### Shared judgement on a review round, items 1–6

1. Both assessments are dispatched on the same package and posted on the PR
   verbatim, each under a header naming the PR, the revision and the
   findings. I never summarise one away.
2. **I investigate disputed facts myself**, in the repository and tests,
   rather than asking anyone to settle something a few tool calls answer.
3. **A focused follow-up to Astra costs no commit and no Codex round** — the
   disputed recommendation, Fable's reasoning, the new evidence and the exact
   question. Everything not asked about keeps its status, including questions
   waiting on David.
4. **A purely technical disagreement that survives is settled Astra's way**,
   reasoning recorded — against the Fable assessor or against me (David,
   2026-12-21). Unanimity is not required and the Fable assessor does not
   have to agree.
5. **Intended behaviour and accepted user-facing shortfalls are David's** —
   including his own use of the software factory — where no decision he has
   made covers them and the question test makes them his (*Planning*,
   rule 7); a consequence a settled decision reaches is settled with
   it, and the reply names the decision (`agent-working-rules.md`, *A
   reversible choice proceeds on the recommendation*). Agent agreement never
   substitutes for his answer, and a clean later round never clears a
   question he has not answered.
6. I implement what is agreed and verify the failure class across materially
   different paths, not just the reviewer's example. **Before the batch is
   pushed, the round's `review-action` block names each finding's class and
   shows the sweep of that class** — every member found, with the command
   that found them; the post-push thread reply cites that block and names the
   commit (`pr-watch` step 3.6 posts the block). **A push that landed after
   the round's review and before both assessments is disclosed in that
   block**: the commit, what it contained, and whether it touched a line a
   finding names; an early push of a fix is named as a breach of the
   write-gate rule, and a build report David asks for carries it under
   *Where it disagrees with the builder*.
