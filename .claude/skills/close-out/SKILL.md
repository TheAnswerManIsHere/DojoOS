---
name: close-out
description: Close out a pull request — load immediately before merging any PR, and follow it through everything the merge owes afterwards. Holds the mechanics of the contract's close-out sequence — the last reads before the merge (what counts as a Codex review having returned, the two things no gate proves), the squash-merge, syncing the Repl and running the Post-merge verification section through the Replit connector in one request, reading whether the Repl holds commits of its own, the harvest-notes comment, and the merge report's contents. Nicknamed Devon, after the man who debriefs every mission. NOT the review loop before the merge (that is `pr-watch`) and NOT the fleet sync (`sync-fleet`).
---

<!-- SYNCED FROM KITT — do not edit in a consumer repo. Local edits are overwritten by the next sync and their reasoning is lost; change KITT instead. -->

# Close-out (Devon) — the mechanics of merging and what follows

The rules are `claude-core.md`, *Close-out is mine, end to end*: the bar, the
outage stop, the six-step sequence and what makes a merge wait on David. This
skill is the mechanics of each step. The contract governs on any conflict.

## Before the merge: reading whether the review returned

- **Every PR in the standard loop gets a Codex review and none merges before
  it returns** (Trivial waits only for the automatic pass, to read it for a P1
  — a phase registry PR and a display fix not even for that; Documentation waits only for the
  automatic pass, as an input; a prototype-phase PR waits for none; the one summary is `claude-core.md`'s
  table in *Review loops*). A round I
  requested but haven't received is not convergence, and one still Running 15
  minutes on is a stall (*Waiting, and scheduled check-ins*, item 4). A pass on
  a commit I have since pushed past has not reviewed the diff that would
  merge. What counts as returning is `claude-core.md`'s, *Close-out is mine,
  end to end*: the connector naming this exact commit — a clean pass's
  comment by its `**Reviewed commit:**` line, a findings review by that line
  or, where it has none, by GitHub's `commit_id` on the review — or, on a
  round nobody requested, the review-summary row reading **Completed against
  this exact commit** (admitted only there, since that comment is rewritten
  in place each round). **A 👍 never counts.** A pass I
  cannot read is a parser behind the source, not proof no review ran: I read
  the PR before saying the loop never started, and a genuinely new shape is
  read on the PR, judged on my recommendation and reported as a 👀 FYI naming
  the shape, never guessed at.
- **Two things no gate proves, still mine to check by eye**: that every
  requested round came back (two requests can name one commit and a single
  pass satisfies both), and that the pass I am reading covers the head that
  would merge.

## The sequence, step by step

1. **Re-verify live PR state immediately before merging** — a fresh
   `pull_request_read`, not cached green. If anything moved, re-work the bar.
   **Where the acceptance lock is enabled, compare the base lock too**
   (`planning-contract.md`, section 9): a `Review gate` success ends
   `lock <7 hex>`, the lock it was decided against. Run
   `git fetch origin main && node scripts/acceptance-lock.mjs hash` (in
   KITT, `core/scripts/`); its `lock <7 hex>` must equal the status's. A
   mismatch, or a status still `pending` after a lock change, holds the
   merge until the gate has posted against `main`'s current lock: merge
   `main` in if the gate says the evidence is stale. This binds whoever
   merges, a display fix's auto-merge excepted, which the after-merge audit
   covers.
2. **Squash-merge.** Every merge in this repo, whoever clicks it. A display
   fix's PR is auto-merged when CI is green, or merged on the CI wake where
   the repository does not allow auto-merge (`working-modes.md`, *The display
   fix*); its merge event wakes me for step 3, and step 1 is read then.
3. **Sync the Repl and run the verification in one request, then read the
   result in one question** (David, 2026-12-03; the two-call sequence below).
   The request is a fast-forward-only sync, which cannot overwrite a commit
   made in the Repl: a Repl `main` ahead of GitHub's is left as it is, and a
   diverged one refuses. So no read comes before it. The one `ask_question`
   afterwards reads `git status -sb` and the checked-out SHA: the SHA
   matches the new `main` commit **and** the worktree is clean — neither
   check substitutes for the other. **Ahead or diverged** means the Repl
   holds commits made in it, which are moved to a pushed branch and the
   Repl's `main` realigned (*This environment's git constraints*), and the
   sync and step 4 run again. Still **behind** means it hasn't landed: re-ask
   at ~15-second intervals up to 4 tries, then report a sync problem.
   **Every merge, with no exception I reason my way into** — not "the
   project is paused", "no product surface", or "the Repl will pick it up
   anyway": drift is the sum of those judgements, and an unneeded sync costs
   nothing. **The Repl's `replId` is read from the consumer's
   `replit-environment.md`**, never searched for; where that file does not
   carry it, I resolve it once and add it there in my next pull request.
4. **Execute the PR's Post-merge verification section** in that same request,
   after the sync (read-only scoping stated), when it has content; the same
   question reads its results. Checks that ran on a head the sync did not
   reach did not run, and go again once it has. A step that would start a
   paid AI run is not read-only and runs
   under David's paid-run rule: a ceiling set before it starts, and a stop
   for him at a $10 worst case in a run, $10 across a task, or past $100 in the month
   (`uat-doc-format.md`, *Lanes*).
5. **Post the harvest-notes comment** on the workstream issue (production-phase
   product PRs; a prototype-phase PR and a display-fix PR post none).
6. **Merge report to David**, kept short (interaction rule 5): both SHAs, verification results, and
   the UAT handoff naming what to go click — the judgement steps, since `/uat`
   settles the machine lanes itself, running only what the lifecycle left
   unrun, screen facts included (the `uat` skill, section 3, and *Where the
   browser automation lives*) — plus the reminder that `/uat` walks him
   through it; for a prototype-phase PR, that the head is on `main` and
   unpublished, and which questions it asks (the `prototype` skill); the PR's
   **Decisions taken on my recommendation** entries, one line each; and,
   last, its plain-English summary (*A reversible choice proceeds*, rule 2) —
   ending on the `✅ **PLAN DONE** —` line when this merge finished the
   approved work and nothing of mine is scheduled after it (under the
   acceptance lock, not while any of the feature's items is `pending`:
   `planning-contract.md`, section 9), with the
   `archive` skill's check run first and its result above that line (that
   skill, *When it runs*; a UAT owed starts `/uat` instead, and the line
   waits for the run); a merge that waits
   on him ends on a 🛑 banner, with a push notification beside the hook's
   alert (interaction rule 6). **Nothing of mine
   follows the merge report**; when more approved work is startable, its
   resume is armed before the report is written (*Waiting, and scheduled
   check-ins*, item 0). **No build report follows it**: that is the
   `buildreport` skill's, only when David asks.

## Working the Replit connector during close-out

(`claude-core.md`, *Connectors → Replit*, holds the authorization boundaries;
`replit-platform.md` the platform.)

- **`ask_question` reads, `update_app_using_prompt` acts.** Only
  `ask_question` returns text; the write channel returns a status, never the
  result. `phase: "busy"` means the request was dropped: wait two to three
  minutes, then re-ask (an immediate resend only bounces). `"updating"` is not
  busy: re-invoking opens a new agent turn. Ask it to **run named commands and
  report output** (quotable evidence), not how something works.
- **Close-out's connector work is a two-call sequence**: one
  `update_app_using_prompt` carrying the fast-forward-only sync, then the
  PR's checks with an explicit read-only instruction for them; wait (about
  15 seconds for a sync alone, a few minutes with checks); then one
  `ask_question` for `git status -sb`, the checked-out SHA and each check's
  output. A long check list is read in more than one short question
  (`replit-platform.md`, *The connector*: a reply past 60 seconds is lost). A
  paid AI step — proceeding under the paid-run rule, or past one of its stops
  on his go-ahead — goes in a separate request that names its paid calls and
  worst-case cost, its ceiling, as the only
  thing it may do beyond reading (`uat-doc-format.md`, *Lanes*).

## Detail moved from the core contract (KITT #363)

`claude-core.md`, *Close-out is mine, end to end*, states the bar and the
sequence and points here; these are the passages it no longer carries,
verbatim from `git show 76f3c99:core/.agents/core/claude-core.md`. Where
this text and the core disagree, the core wins.

- **A Codex code-review outage is a FULL STOP.** Not the security-review
  usage-limit bounce, which is metered separately and means "ask for the code
  review." A genuine code-review outage means: stop building production-phase
  code, tell David immediately as a 🛑 with a push notification, say which PRs
  are blocked and in what state, and wait. Noticing recovery is not permission
  to restart. A prototype-phase feature owes no Codex review, so its work
  continues. A Documentation PR is among the blocked: its one pass never
  proceeds without Codex's automatic review. **When a stall becomes an
  outage:** a Codex code review that stalls twice on the same head — no
  connector review or comment naming it (by its line or, for a findings
  review without one, its `commit_id`, as the bar above reads it) and no
  review-summary row reading Completed against it, 15 minutes after the
  request and again 15 minutes after the one bare re-request (*Waiting, and scheduled check-ins*, item 4) —
  is an outage from that wake. A security review left Running is not one: the
  merge bar is the code review.

**No PR waits for David's click.** A change to `.claude/settings.json`
permissions, a CI check that constrains me, or a contract line granting me new
autonomy merges under the same bar as everything else. Exactly three things
make a merge wait on him: the irreversible list; a corrected head whose
shortfall is a product decision the question test makes his — what the
product should do, or a user-facing
consequence he has not accepted (*Planning*, rule 7); and a PR
whose review gate fails because the assessors genuinely cannot run, which only
his waiver releases (*Shared judgement on a review round*). The waiver never
opens the acceptance lock, and a lock failure is not his click
(`planning-contract.md`, section 9). A push made before
a round's assessments makes no merge wait on him: the gate notes it. A review-loop
PR's second review, a Trivial P1 and a second-review finding worth reopening
are mine, reported. **What
replaces the gate is visibility:** the PR body and the merge report each carry
one line naming the latitude the change grants me, and the reversible choices
I proceeded on. The harness classifier that refuses my in-place edits to guard
files is the platform's layer, unaffected. Publishing is never automatic.
