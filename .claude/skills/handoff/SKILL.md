---
name: handoff
description: Decide whether this session's context should move to a new session, and if so make it survive the move. Use when David says /handoff, "let's start a fresh session", "should we hand this off", or when a session that finished one thing is about to start something else. Asked as a question, it gives the verdict and waits for his go. First judges whether a handoff is actually needed and stops if it isn't. When it is, externalizes the session's load-bearing context onto the workstream issue, writes the prompt for the new session, and starts that session itself with the prompt — falling back to a copy-pasteable prompt only where it cannot. NOT for durable end-of-feature learnings (that's /document) and NOT the cross-tool docs/handoff/ folder.
---

<!-- SYNCED FROM KITT — do not edit in a consumer repo. Local edits are overwritten by the next sync and their reasoning is lost; change KITT instead. -->

# /handoff — moving a session's context to a new session

A session accumulates context that exists nowhere else: what we settled and
why, what we ruled out, what turned out to be a dead end. Ending that session
throws it away. **This skill decides whether that matters, and when it does,
moves the context into something a cold session can read.**

Two boundaries, because the names collide:

- **`/document`** harvests learnings that outlive the *task* into the durable
  docs. `/handoff` carries the state needed to continue the *work*. A handoff
  that finds durable learnings notes that `/document` is owed — it never does
  that job itself.
- **[`docs/handoff/`](../../../docs/handoff/README.md)** is cross-*tool*
  transit (Replit can't post to GitHub threads) with a delete-when-addressed
  obligation. A Claude→Claude session handoff is not that and does not write
  there.

**This always runs in the main loop, never a subagent.** The session's own
context *is* the subject matter, and a subagent has none of it — the same
reason a `/document` harvest isn't routable.

**That makes this a standing dispatch BAR under `CLAUDE.md`'s
*Model, cost, and routing* (an unclassified judgement does not dispatch; a dispatch bar is a contract change)** — pre-registered here,
in writing, rather than claimed in the moment. It is deliberately **not**
one of the core's named judgements (and was not overridden by
the 2026-08-17 always-Fable rule while that stood, until David narrowed it on
2026-10-04), and the reason is functional rather than a plea about context: a dispatched
judgement packages **material plus its evidence** for a verdict, while the
Step 1 verdict below is **enumeration from memory** — you cannot package what
you have not yet noticed, and noticing is the whole task. A stronger model
does not fix absent evidence. **Removing this bar is a contract change that
ships through the ordinary PR path, never a mid-task call.**

## Step 1 — Is a handoff actually required?

Run this first, every time, before writing anything. The common case David
described is real — we finished something and are turning to something else —
but it is not automatic.

**Stay in this session if any of these is true.** First match wins:

1. **Mid-flight in a stateful ceremony** — a plan-review loop between rounds,
   a PR watch before close-out, an outstanding `@codex review`. CLAUDE.md
   already forbids routing a review loop to a cold *subagent* because round
   number, declines, flip conditions and the cumulative-diff rule are running
   state; a cold *session* is the identical argument. Finish the loop.
2. **Live state no artifact can carry** — an in-flight debugging hypothesis
   chain, a background task still running, working-tree changes that are
   still being edited rather than finished.
3. **The load-bearing context fits in a few lines** — then restating it in
   the next turn is cheaper than the whole ceremony, and the ceremony is the
   more expensive mistake.

**When nothing is left to carry and nothing is next here, the answer is
neither stay nor hand off but archive** — the `archive` skill's question,
not this one's.

**Hand off when** the next work belongs to a **different workstream** than
the context this session holds, and none of the three above applies. That
divergence is the whole signal: context for workstream A is dead weight and
active noise while working on workstream B.

**A second, independent trigger: session cost.** A session David returns to
later re-reads its entire transcript uncached on each return — the reason the
area-work rule in CLAUDE.md exists at all. Once a transcript has grown large
and the work will span a return, handing off is cheaper than carrying it,
**even for the same workstream**. The three stay conditions still win on
conflict: finish the round, *then* hand off.

**A third trigger: an increment boundary** (David, 2026-12-03). Every model
call re-reads the whole context, so a call late in a long session costs
several times one early in it, and the harness compacts a context that
reaches its threshold, mid-task and lossily. So when a merge's close-out is
done and more approved work follows, read `get_session` (no `session_id`):
with `external_metadata.context_usage.used_tokens` past about 350k, or
close enough to `autocompact_state.threshold` that the next increment would
cross it, the next increment starts in a new session. A boundary is the
only place this trigger fires; stay condition 1 holds a live loop here
whatever the count.

**The destination has to be named.** Sections 6 and 7 of the prompt — first
action and out of scope — cannot be written without knowing what the new
session is for. If David hasn't said, ask one question, under its ID (`claude-core.md`, interaction rule 4), before Step 2.

**Report the verdict in one line either way.** If the verdict is *stay*,
**stop there** — name in one line what I'd have carried, so David can
override, and do not build the artifact anyway. If the verdict is *hand off*,
proceed without asking when he told me to hand off (`/handoff`, "let's start a
fresh session"). When he only asked ("should we hand this off?"), the verdict
is the answer: I give it, close with "Should I …?" and wait
([`agent-working-rules.md`](../../../docs/ai-context/agent-working-rules.md#a-question-is-answered-then-it-waits-david-2026-12-29),
*A question is answered, then it waits*).

## Step 2 — Readiness gate

A handoff can be *needed* and not yet *possible*. All of these must hold
before Step 4 writes anything:

- **Everything worth keeping is committed and pushed.** A new session gets a
  fresh container and a fresh clone — unpushed work does not cross, silently.
  **The default is push**, as a WIP commit if it isn't PR-ready. The one
  alternative is work this session is *deliberately abandoning*, and it is
  spent only by **enumerating** it — each file and why it isn't worth
  keeping, written into the handoff comment. "Some scratch edits will be
  lost" is not an enumeration and does not clear this gate; if the list
  can't be written, push instead.
- **No resume point lives in a working tree.** A file the destination needs
  — an approved plan above all — is named in the prompt, the handoff comment
  or the State of Play only once it is pushed, by its pushed path, or once
  its text is quoted into the issue. A path that exists only in this
  container is refused as a resume point, never written down as one. An
  approved plan not yet committed is committed now (`claude-core.md`
  Planning rule 3), or, if it failed the disclosure check, is on the private
  path that rule names — a draft item no session can read back, so the
  prompt says the destination asks David to paste it
  (`workstream-tracking.md`). The abandon-by-enumeration alternative above never
  covers a file the destination needs. (Overhype.me #631, 2026-10-12: a
  State of Play line read *"plan in the planning session's working tree"*,
  nothing refused it, and the approved plan was lost with that container.)
- **Session-bound obligations are enumerated.** PR subscriptions
  (`subscribe_pr_activity` binds to *this* session) and any armed
  self-check-in or trigger do **not** transfer. Each one becomes either an
  instruction in the prompt or something this session closes in Step 6: a
  background wait it stops, or a `send_later` one-shot it leaves to fire and
  no-op, since deleting one is refused (`claude-core.md`, *Waiting* item 3).
  Handing off a watched PR without this is how a PR goes quiet with nobody
  watching — the PR #458 shape.
- **Any outstanding review round is named.** If `@codex review` is posted and
  unlanded, the findings will arrive in a session that never asked for them.
  Step 1 usually says *stay* for this reason; if we hand off regardless, the
  prompt must say so explicitly.

## Step 3 — Disclosure check

An issue body is treated as public, whatever the repository's visibility. Run the
[canonical disclosure check](../../../docs/ai-context/workstream-tracking.md#what-must-never-happen)
before writing to an issue. A handoff that fails it stays on the private path
— nothing is written to the issue, and I say plainly that nothing was
persisted there. Step 5 still starts the new session: its prompt goes to the
session, not to GitHub, so the check does not bar it.

## Step 4 — Persist to the workstream issue

The [State of Play block](../../../docs/ai-context/workstream-tracking.md#the-state-of-play-block)
already exists to make a workstream "resumable cold, in a fresh session with
zero prior context." That is this skill's channel; don't invent a second one.

**If a workstream issue exists:** refresh the whole State of Play block
(replace that section only, preserve the rest of the body), **then** add a
handoff comment. The comment never substitutes for the block — a
free-standing comment leaves the block's resumable-state claim stale, which
is the drift `workstream-tracking.md` warns about and a mistake an earlier
handoff actually made (PR #424). `/status-all` and any cold reader check
the block, not the comment stream; `/status` reads both — the block for
state, the 👀 FYI comments for what happened since David last looked (the `status` skill, *Where it is collected from*).

**If none exists** — the Discovery gap `/status-all` names — open one. First
apply the [backlog promotion rule](../../../docs/ai-context/workstream-tracking.md#the-backlog-work-thats-queued-but-hasnt-started):
search for an open `queue:` issue already describing this work and promote it
rather than opening a duplicate. Otherwise create the issue at whatever stage
the work is genuinely at (usually `stage:discovery`), `waiting:claude`, and
the right `mode:`.

**A handoff is not a lifecycle transition.** `stage:` does not change, and
`waiting:` does not change either — whoever held the work before holds it after.
Only the narrative moves.

The handoff comment is a fixed shape:

```
## Handoff — <YYYY-MM-DD>

**Handing off because** — one line.
**What just finished** — what this session completed, and where it landed.
**Settled this session — do not re-open** — each decision plus its one-line why.
**Ruled out** — each rejected alternative plus why it was rejected.
**Live state that does not cross** — unpushed work being abandoned (never a
  file the destination needs: Step 2), PR subscriptions dropped, background
  waits stopped, one-shots left to no-op, background tasks.
**Still open** — undecided threads, each stated as the actual question,
  with the ID it was asked under here; the destination numbers its own
  questions from `Q1` (`claude-core.md`, interaction rule 4).
**Durable learnings** — where they went, or "/document owed on #N".
```

*Settled* and *Ruled out* are the two that earn their keep: without them a
cold session re-derives a closed decision and presents it as a fresh idea.

## Step 5 — Write the prompt, and start the new session with it

**When the verdict is hand off, I start the new session myself** (David,
2026-11-17: *"Can we update the skill so that when it decides to hand off it
just does it?"*). Until then this step ended on a prompt for him to paste
into a session he opened by hand — not a decision anyone made, but a skill
written as though a session could not start another.

One prompt per destination session. Multiple destinations get multiple
prompts and multiple sessions — never a merged prompt, which guarantees the
new session loads context for work it isn't doing.

**Starting it:** `create_session`, from the `claude-code-remote` tools (load
them with `ToolSearch` if they are deferred), once per destination, with:

- `prompt` — the prompt below, exactly as written;
- `source_url` — `https://github.com/` and the destination repository's
  `full_name` exactly as `list_repos` prints it, capitals included, so the
  new session starts with it checked out (for work in another repository,
  that repository, which is why item 3's attach step opens with its own
  condition: the session checks its checkout and skips it). **Never the
  lowercase spelling** a session's own setup notes and `add_repo`'s clone
  address use: a session started from it opens in `/home/user`, one level
  above the checkout, so the repository's skills, settings (its denied
  actions included) and hooks (David's phone alert included) never load.
  Measured 2026-12-23 with Overhype.me: lowercase opened in `/home/user`
  without them; the exact spelling, otherwise the same call, opened in the
  checkout with them (one run each). The mechanism is inferred: the folder
  is named with the capitals;
- `source_revision` — the branch the new session should start on, `main`
  unless the work continues on a pushed branch, never left out: without it
  the session starts in the checkout but on no branch (one run, 2026-12-23,
  exact spelling). Until then this entry blamed its absence for the
  `/home/user` start, from one test each way on 2026-12-05;
- `title` — what the destination work is, in the `retitle` skill's form.

Everything else is left to inherit. The tool's own schema, as read
2026-11-17: `environment_id` *"Defaults to the calling session's
environment"*; `model` *"Defaults to the calling session's model"*;
`permission_mode` *"omit to inherit it"*; and `effort` *"not inherited from
this session. Omit it to use the default."* A model or effort is never set
here, since that is David's (`claude-core.md`, *Model, cost, and routing*).
The call *"Returns the new session's ID and status"*; the id and the title
are what this session reports.

The prompt is also shown in chat, as one fenced code block per destination:
it is the record of what the new session was told, and the fallback below.

**Where I cannot start it** — no `create_session` tool (a local terminal, a
Remote Control session), or the call is refused or fails — the step ends as
it always did: the prompt in chat for him to paste, and Step 6's 🛑. A
refusal is reported in one line with what it said, never retried in another
shape.

**Write it for a reader with zero context and no access to this
conversation.** Three authoring rules that follow from that:

- **No pointer into this transcript** — no "as we discussed", no pronoun
  whose referent is a message the new session cannot see. Absolute dates,
  issue and PR numbers only.
- **Settled decisions go inline, not behind a link.** A session that must
  click through to learn what's closed will start reasoning before it clicks.
  This is the payload; everything else can be a pointer.
- **Never assert live state — point at how to check it.** The same rule
  `docs/handoff/README.md` already established: a snapshot goes stale between
  writing the prompt and pasting it.

The block carries these seven, in order:

1. **Frame** — what this work is and where it sits in the lifecycle, in a
   sentence or two.
2. **Read first** — `issue #N`, its State of Play and the handoff comment
   dated `<date>`, and every file the work rests on by its pushed path and
   branch — never a working-tree path (Step 2).
3. **Setup** — opening with whether the new session owes an Astra sign-in,
   said in words: its work is named as one of the three kinds that can reach
   an Astra review, or as one that cannot
   ([`claude-core.md`](../../../.agents/core/claude-core.md), *Astra*:
   David, 2026-10-29 and 2026-12-03). An owed sign-in comes before
   everything else in the new session, the attach step below included —
   then the branch and how to get on it, which PR to
   re-subscribe to,
   what to verify live rather than trust, and — **whenever the work is in a
   repository other than the new session's primary one** — the attach step,
   named as the first action after any sign-in, and by its full tool name:

   > Right after the Astra sign-in (or first, if none is owed), if this session was not started with
   > `<owner>/<repo>` checked out, attach it before anything else: call
   > `mcp__Claude_Code_Remote__add_repo` with owner `<owner>`, repo `<repo>`,
   > access `<read|push>`. Run the clone command it returns, then call
   > `mcp__Claude_Code_Remote__register_repo_root` with the clone path. If that
   > tool does not resolve in your session, read the repo's `CLAUDE.md`
   > directly — registration only triggers the automatic load. Do NOT pre-check
   > the repo with `git ls-remote` or `curl` first — an unauthenticated probe
   > returns 404 for a repo you do have access to, and sends you down the wrong
   > path.

   **This is a required line, not a reminder.** A session is scoped to its
   own repository, so every GitHub call against another one fails until it
   attaches — and a denied call is indistinguishable from "the issue does not
   exist", so the new session concludes the handoff pointed it at something
   imaginary. Name the tool with its server prefix: a bare `add_repo` does not
   resolve, and the session then has to guess. A refusal of the attach itself
   by the auto-mode permission classifier is a 🛑 for David, not a broken
   handoff ([`add-repo-refused-in-auto-mode.md`](../../../.agents/memory/add-repo-refused-in-auto-mode.md)).
4. **Mode, phase and tier** — feature or bugfix, the feature's phase
   (production, or prototype by David's declaration, with the regime —
   [`working-modes.md`](../../../docs/ai-context/working-modes.md#the-prototype-phase-per-feature-david-2026-09-26)),
   the ceremony tier, and which skill to invoke on entry (`/status` is the safe
   default first move: it briefs David from the issue record and the plan,
   and repairs stale tracking on the way).
5. **Settled — do not re-open** — the inline list from the handoff comment,
   then every question still open with David, each re-asked in the prompt
   under a fresh ID counting from `Q1` with the old ID named once beside it
   (`Q1`, asked here as `Q4`), so the new session's numbering starts clean
   (`claude-core.md`, interaction rule 4).
6. **First action** — one concrete instruction, not a menu.
7. **Out of scope** — what this session is explicitly not doing, so it
   doesn't wander back into the workstream we just left.

Length is whatever those seven honestly need. A prompt that omits a settled
decision to stay short has failed at the only thing it does.

## Step 6 — Close this session's obligations

Before handing back: `unsubscribe_pr_activity` for anything this session was
watching that the new session now owns, stop any background wait it started
(a `send_later` one-shot is left to fire and no-op: *Waiting* item 3), and state
in one line what this session is still on the hook for — normally nothing.
A UAT run on the workstream this hand-off carries goes with it, whether
owed or paused partway, since the new session inherits that workstream and
resumes a paused run on it (the `archive` skill, Step 1 item 8, and the
`uat` skill, section 1 items 0 and 2); a
run on a workstream the hand-off left behind, owed or started here and
left unfinished, stays here and is named (the `archive` skill, Step 1
item 8). Where Step 5 fell back to a pasted prompt, nothing has gone yet.
An abandoned subscription is worse than none, because it looks like coverage.

Then report: the issue written, the prompt, the new session's title and id,
and the one-line verdict from Step 1. This hands the turn back to David with
its plain-English summary (`claude-core.md`, *A reversible choice proceeds,
and every hand-back says what it did*, rule 2).

**A session I started rings nothing from here.** Where it owes an Astra
sign-in, that is its own first act (item 3 of the prompt), a 🛑 in *that*
session that rings him by the alert hook (`claude-core.md`, interaction
rule 6) from the place that actually needs him; a banner here too would ring
him twice for one thing. Where it owes none, it runs without him and rings
when it has something for him. The summary says the new session is running and what this one
still holds — nothing, or a UAT run that stayed here (Step 6). `/archive`
is his when he wants it — it never archives, only shows whether the session
is ready — and it starts that run rather than marking the session ready
over it (the `archive` skill, Step 1 item 8). **Where Step 5 fell back** to a pasted
prompt, the hand-off waits on him, and the hand-back is a 🛑 banner —
opening the new session with the prompt above — as before.

Step 1 never runs unasked at a unit's close: I raise a hand-off only when one
is actually needed (`claude-core.md`, *Watching the PRs I open*), and then run
this skill from Step 1.

## Model tier

Runs wherever the session already is — it cannot move, since it needs this
session's context. The triage in Step 1 is the only real judgement; the rest
is mechanical.
