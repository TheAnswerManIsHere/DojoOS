---
name: archive
description: Answer one question cheaply — "are we done with everything this session needs to do, and should we archive it?" — and, when the answer is yes, show the 📦 READY TO ARCHIVE marker so David can archive it from the app; it never archives the session itself. Runs before every ✅ PLAN DONE line, and when David says /archive, "can we archive this", "are we done here", or "should I close this session". Checks only what dies with the session (unpushed work, a PR this session watches, armed check-ins, running tasks, unpaid close-out, unpersisted learnings, an open ask, a pending acceptance item, a UAT run it owes — its own work's, or one it started and left unfinished, unless a hand-off carried that workstream to a session `/handoff` started), returns one of three verdicts — continue, hand off, archive — and starts /uat when a run is owed (asked as a question, it gives the verdict and starts nothing). NOT /handoff (which moves context and costs far more) and NOT /next or /status (which rank or report work); this skill reads no workstream but its own.
---

<!-- SYNCED FROM KITT — do not edit in a consumer repo. Local edits are overwritten by the next sync and their reasoning is lost; change KITT instead. -->

# /archive — is this session finished?

One question, answered with a handful of reads: **is anything of value held
only by this session, and is anything startable here next?** If neither, the
session is finished and I say so with a marker he cannot miss (David,
2026-10-22: *"I'd like to be able to just answer the one question of 'should
we archive?'"*). **I never archive the session; David does, from the app**
(David, 2026-12-04: *"I want to modify the /archive skill so that it does not
attempt to archive the session. I want a big, clear icon that I can
immediately identify as 'this session is ready to be archived' along with a
message letting me know the result of the check."*).

## When it runs

- **Before every plan-done line** (David, 2026-12-04: *"when a plan is done
  and you're going to give me the 'Plan Done' report, I want you to then run
  the /archive skill"*): in the turn that would end on `✅ **PLAN DONE** —`,
  after the merge report's work and, in KITT, after `sync-fleet`, so its
  check reads the session as it will be left (`claude-core.md`, *A
  reversible choice proceeds, and every hand-back says what it did*,
  rule 2). A UAT run owed starts the `uat` skill instead, and the
  plan-done line waits for that run's end (Step 2).
- **When David types `/archive`** or asks in words whether the session can
  be archived. **Asked in words, it is a question**: I give the verdict and
  what it rests on, change nothing, start neither `uat` nor `handoff`, and
  close with "Should I …?" where something is left to do
  ([`agent-working-rules.md`](../../../docs/ai-context/agent-working-rules.md#a-question-is-answered-then-it-waits-david-2026-12-29),
  *A question is answered, then it waits*). Everything below that acts is for
  the typed command and the check before a plan-done line.

Nowhere else: not after a merge that leaves approved work, and not on my own
initiative.

**It is cheap on purpose.** No ranking (`/next`), no repo-wide fetch
(`/status-all`), no prompt-writing (`/handoff`). It reads this session's own
branch, its own PRs, its own scheduled wakes and the UAT record on its own
workstreams, and nothing else. A check that
needs more than that is not this skill's.

**It runs in the main loop, never a subagent** — the same bar the `handoff`
skill pre-registers, for the same reason: most of the checklist is
enumeration from this session's own context, which a cold worker does not
have. Any model tier.

## The asymmetry that sets the bar

An idle session costs nothing. A wrongly archived one loses whatever is bound
to the session rather than to the repository — and the container is reclaimed
after inactivity anyway, so unpushed work is at risk whether or not I archive.
So the checklist is exactly **what dies with the session**, and any hit on it
means *not yet*.

## Step 1 — The checklist

Each item is a read or an enumeration, each produces one line. Run all nine;
do not stop at the first hit, since David wants the whole list once.

1. **Unpushed work.** `git status --porcelain` and, for every local branch with
   an upstream, `git log @{u}..` — a dirty tree, an untracked file worth
   keeping, or a commit ahead of origin. A plan draft under `docs/plans/` is
   gitignored by design, so look there explicitly.
2. **A PR this session opened or watches that is still open.** One
   `list_pull_requests` for this session's branches (head
   `<owner>:<branch>`, state open) plus the PRs I subscribed to in this
   session. A subscription binds to this session; archiving it leaves the PR
   unwatched — the PR #458 shape the `handoff` skill names.
3. **Armed scheduled wakes bound to this session.** `list_triggers`, kept to
   enabled entries whose `persistent_session_id` is this session's id
   (`get_session` with no id returns it). A `send_later` into an archived
   session is a wake into nothing. A one-shot whose only condition has
   already resolved — a Codex check-in on a head that has since merged — is
   not a hit: it fires once, no-ops and disables itself (`claude-core.md`,
   *Waiting, and scheduled check-ins*, item 3), so the line names it as
   obsolete. A live one is cleared only by waiting for it to fire, never by
   deleting it, which that item refuses.
4. **Running work.** A background task, a dispatched agent not yet returned,
   or a review round requested and not yet landed.
5. **Close-out this session owes and has not paid** (`claude-core.md`,
   *Close-out is mine, end to end*): a merge without its Repl sync, an unrun
   Post-merge verification, the harvest-notes comment, the merge report not
   delivered (a build report is never owed: it runs only when David asks,
   the `buildreport` skill), in KITT finished work that changed `core/`
   and has not been delivered by `sync-fleet` (KITT's `CLAUDE.md`,
   *Delivering the payload*), or a workstream issue whose State of Play,
   or labels no longer match what happened. Enumerated
   from this session's own record; the issue is read only if the session
   touched one.
6. **Learnings held only in chat.** A Type 1 rule or a "remember this" not yet
   written to its file, or a `/document` owed and not noted on the issue.
7. **An open ask** David has not answered, a 🛑 banner or a closing "Should
   I …?". Archiving discards the context
   his answer would land in.
8. **A UAT run this session owes** (David, 2026-11-23: *"needs
   to check if there's any existing /uat open for that session prior to
   agreeing to archive it. If there is a UAT owed, it should not archive and
   should instead start the UAT."*). Two kinds of unit, each run through
   the `uat` skill's own script lookup and run record:
   - **Work this session finished** — the `uat` skill's section 1 item 0,
     applied unchanged: a unit this session merged or delivered, or
     inherited by a `/handoff` prompt, whose PR body carries a `## UAT`
     section (or a legacy doc on current `origin/main`) and whose
     workstream has no finished run record, a run recorded `in progress`
     included.
   - **A run this session started or resumed** and left unfinished,
     whatever work it tests — a session opened to test someone else's
     PR included — read from the run record's `in progress` verdict
     (the `uat` skill, section 5).

   **Neither kind is a hit on a workstream this session handed to a
   session the `handoff` skill started**, whether its run is owed or
   paused: the run went with the workstream, since the `uat` skill's
   section 1 item 0 makes that workstream the new session's by
   inheritance and its item 2 resumes a paused run there. A hand-off that
   fell back to a pasted prompt releases nothing until that session
   exists.

   The session holds the context that run starts from; archiving sends it
   to a cold repository-wide search. Either kind is carried into the `uat`
   skill by name, so its named-run and resume rules apply rather than its
   search.
9. **An acceptance item still `pending`** in a feature this session built
   under the acceptance lock (its `.agents/acceptance/<feature>.json` on
   `main`): the feature is not finished (`planning-contract.md`, section 9),
   so no plan-done line. It is a hit (*continue*) when the next increment
   is startable in this session; when that increment waits on a named event,
   it is not a hit, and an *archive* or *hand off* verdict names the item
   and that increment.

## Step 2 — The verdict

Exactly one, first match wins:

| Verdict | When |
| --- | --- |
| **continue** | Any checklist hit, or approved work in this session's plan is still startable here. Name each hit and the action that clears it. |
| **hand off** | No hit, the next work is in a different workstream, and this session holds context worth carrying (the `handoff` skill's Step 1 test). Under an explicit `/archive`, run the `handoff` skill, which starts the new session itself, or hands David the prompt where it cannot (the `handoff` skill, Step 5). Before a plan-done line, only report it and recommend `/handoff`: the next work is not yet approved, and a new session is not mine to start for it. |
| **archive** | No hit, and nothing worth carrying: the work is done, or the next work starts cold just as well. |

**A UAT owed is a *continue* that starts the run** (item 8), under the typed
command and before a plan-done line alike: I do not stop on the verdict — once
every other hit I can clear is cleared, I start the `uat` skill in the same
turn, which finishes any close-out of mine still short of `stage:uat`
before the walkthrough's first step (its section 1, item 0). Before a
plan-done line, the line is not written: the approved work is not finished
until the run is accepted (nor, under the acceptance lock, while any item is
`pending`: `planning-contract.md`, section 9), and the run's end-of-run hand-back carries it
(the `uat` skill's `run-record.md`, section 6), after this check runs
again. **The turn that opens that run ends on a 🛑 banner with a push**
(`claude-core.md`, interaction rule 6), naming the run and its first step:
it stands where the plan-done line would have rung, and he may have walked
away, so the `uat` skill's no-banner carve-out for an active run starts with
his first reply, not before it.

A *continue* whose every hit I can clear myself is not a verdict to stop on:
clear them (push, post the comment, persist the note), say so, and re-run
Step 1. A hit only David can clear — an open ask, a step that is his — stays
*continue* and names it.

## Step 3 — On an *archive* verdict, the marker

**I do not archive the session** — no `archive_session`, no `send_later` to
call it later. The verdict is shown with the marker below, a level-one
heading at the start of its own line, exactly:

```
# 📦 READY TO ARCHIVE
```

Nothing else I write uses 📦 or that heading, so it means one thing on sight.
The lines under it are the check's result: what was verified, one short line
per group of checklist items. Archiving is then David's, from the app; if he
writes instead, the session simply carries on.

A *continue* or *hand off* verdict never carries the marker. Its heading is
plain text — `NOT READY TO ARCHIVE — <why, in a few words>` — followed by
each hit and what clears it.

## Shape

An *archive* verdict, here before a plan-done line:

```
Merged PR #231 — Caption editor, Phase 2: undo history, synced the Repl and ran its live check.

# 📦 READY TO ARCHIVE
Checked: pushed and merged, no open PR, no armed wake, no running task.
Close-out paid; no UAT owed; nothing held only in chat.

✅ **PLAN DONE** — the caption editor is built and live
```

```
NOT READY TO ARCHIVE — a UAT is owed here.
  PR #233 — Logging viewer, Phase 1 merged here and its UAT has not been run. Starting /uat now.

🛑 **NEED YOU** — the UAT for PR #233 — Logging viewer, Phase 1 is ready for its first step
```

```
NOT READY TO ARCHIVE — two things die with this session.
  1. Uncommitted edit to scripts/sync.mjs — pushing it now.
  2. PR #233 — Logging viewer, Phase 1 is watched here and waiting on Codex — archiving would leave it unwatched.
  Waiting on Codex's review of #233; its webhook wakes me.
```

The result is part of the hand-back's plain-English summary
(`claude-core.md`, *A reversible choice proceeds, and every hand-back says
what it did*, rule 2). **Before a plan-done line**, the marker and its lines
sit directly above that line, which stays the message's last and is what the
alert hook rings (`claude-core.md`, interaction rule 6); the marker itself
rings nothing. **Under an explicit `/archive`** with no plan just finished,
an *archive* verdict ends on `✅ **PLAN DONE** — this session is ready to
archive`, since a finished session with nothing startable is one he directs
next. A hit only David can clear — an open ask, a step that is his — keeps
its 🛑 banner or open-ask line last instead (interaction rule 6; an unanswered
"Should I …?" is repeated in plain text, rule 3), and no
plan-done line is written. A *hand off* verdict under `/archive` runs the
`handoff` skill, which starts the new session itself and rings nothing here
— the new session's Astra sign-in, where it owes one, rings him from there —
and ends on a 🛑 banner only where it could not start one and he must paste
the prompt (the `handoff` skill, Steps 5–6).

## What this skill does not do

- **Move context itself.** That is `/handoff`, and its prompt-writing is
  the cost this skill exists to avoid until the verdict is *hand off* — then
  it runs that skill, which starts the new session (the `handoff` skill,
  Step 5).
- **Recommend the next task.** That is `/next`; *archive* means only that
  nothing here needs this session.
- **Archive the session.** Never, under any verdict or invocation — not
  this session, not another. David archives from the app.
- **Run unasked** anywhere but before a plan-done line (*When it runs*); I
  raise a hand-off only when one is actually needed (`claude-core.md`,
  *Watching the PRs I open*).
