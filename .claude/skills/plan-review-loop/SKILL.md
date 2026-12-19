---
name: plan-review-loop
description: Use in feature-building mode once the pre-plan conversation has settled intent, or whenever a plan needs to be delivered to David — for his approval, or shown as it starts on his standing approval. Runs the planning loop in-session — Astra and I develop the plan together as peers, reading one contract, with the next action stated by me rather than derived from an assessment. No plan-review PR and no page; everything reaches David in chat, and the approved plan is committed on its feature branch. NOT for bugfix mode, which skips planning entirely.
---

<!-- SYNCED FROM KITT — do not edit in a consumer repo. Local edits are overwritten by the next sync and their reasoning is lost; change KITT instead. -->

# The in-session planning loop

Astra and I develop the plan together. The script spawns Codex CLI with the
`strongestCodex` tier in a read-only sandbox, hands it the same contract I read,
and takes back Markdown. **I hold the authoritative plan**, I argue where I
disagree, I investigate disputed facts myself, and **I state what happens next**.
Nothing parses an assessment. The plan is a file in my working tree, ignored by
git, while we develop it; at approval it is committed on the feature branch
(*Close-out*, item 4); everything David sees arrives in chat.

**The script's path differs by repository, so resolve it once per session**
rather than typing either form. The sync routes `core/X -> X`, so the file is
`core/scripts/plan-review.mjs` in KITT and `scripts/plan-review.mjs`
in every consumer:

```
P=core/scripts/plan-review.mjs; [ -f "$P" ] || P=scripts/plan-review.mjs
```

Every command below uses `$P`. Run it from the repository root.

**This is the planning loop only. The Codex GitHub review of CODE is untouched
and remains David's safety net** — every implementation PR in production phase
still gets it (a display fix David asked for excepted: `working-modes.md`,
*The display fix*); a prototype-phase feature enters **this** loop for its first
version, and for a later one only when David asks in words, and gets no code
review at any version
([`working-modes.md`](../../../docs/ai-context/working-modes.md#the-prototype-phase-per-feature-david-2026-09-26)).

## One contract, two roles

`docs/ai-context/planning-contract.md` is role-neutral and **read verbatim into
every package, by both of us**. It addresses "you" and "your counterpart" and
never says which of us holds the plan. The script's **role block** supplies
that, per role, and it is the only thing that differs between the two packages.

**Read my own copy before I start drafting**, and again whenever I have been
away from the loop. There are two forms; use the one for the stage.

**Before drafting**, once the oracle file exists — the scope-of-work gate below
writes it, and it runs before anything — and when no plan file exists yet:

```
node "$P" --kind scope --slug <slug> --oracle .agents/reviews/<slug>/oracle-<slug>.md --role claude --prompt-only
```

The oracle path is written out, not `$S`, which is assigned only in the
scope-exchange recipe below. **`$P` is the only variable any block here relies
on from another** — every other block assigns what it uses, and the recipe check
enforces it.

The assessment form needs `--plan`, so it is never the pre-draft command; the
scope form yields the same role block, contract, Worth rule and oracle with no
plan. **Returning to an existing plan**, once one is written:

```
node "$P" --kind assess --round <N> --tier <tier> --plan <file> --oracle .agents/reviews/<slug>/oracle-<slug>.md --role claude --prompt-only
```

My copy is written to `<stem>.claude.prompt.md`, a separate file, so it never
overwrites the record of what Astra was sent.

The standards I hold the plan to and the standards Astra holds it to are the
same words, so a difference between our conclusions is one of judgement, not of
briefing. My posture differs and the role block says so: **I develop and hold
the plan; I am not a second reviewer of my own work.**

## The concern ledger

Continuity lives in `.agents/reviews/<slug>/concerns.json`, which I maintain and
the script renders. It is the one piece of state in the loop, and the honesty of
the record rests on me — nothing checks for a concern I never wrote down.

```json
[{ "id": "C1",
   "title": "Cache invalidation is unspecified",
   "raised": "assess-1",
   "source": ".agents/reviews/<slug>/round-1.md",
   "state": "open",
   "concern": "the reasoning as it was written, in full",
   "proposed": "what was proposed instead",
   "evidence": ["src/thing.ts:12"],
   "response": "what I did about it, or argued, in full",
   "david": null }]
```

**States**, and what each one means:

| State | Means |
|---|---|
| `open` | live; renders in full every exchange |
| `addressed` | the engineering concern is genuinely resolved |
| `superseded` | a revision made it moot; say why |
| `withdrawn` | whoever raised it no longer believes it, and said so |
| `settled-over-dissent` | I chose the approach after discussion while Astra maintained its recommendation. **Renders in full every exchange**, keeping both arguments prominent so new evidence has something to argue with, and **it is named in the approval ask**. Distinct from `addressed`, which means the concern was resolved rather than decided over an objection |
| `for-david` | a choice only he can make; renders in full, and blocks nothing else |
| `accepted-by-david` | he accepted the trade-off, in words |

Open, `for-david` and `settled-over-dissent` concerns render in full. The rest
render as one line naming their source, and any of them can be pulled back into
full view by naming it in a discussion — **settled is not closed**.

**Rules I keep, because no check enforces them:**

- **Every entry names its source**, so the original argument can be read rather
  than reconstructed from my summary of it. The script refuses an entry without
  one.
- **Never edit a concern's text to make it look answered.** The `response` field
  is where my answer goes; the `concern` field stays as it was written.
- **A withdrawal is written as a withdrawal**, never folded into `addressed`.
- **`accepted-by-david` is only ever written after he has said so in words.**

## The exchanges

### Before anything: the scope-of-work gate

This is what authorizes the loop to run autonomously: the direction served,
this increment's product intent, must-not-change, settled decisions, the
now/next/never calls already made and the ceremony tier, as a 🛑 NEED YOU
banner with its push notification. See
[`working-modes.md`](../../../docs/ai-context/working-modes.md#the-scope-of-work-gate-david-2026-08-15).
For a prototype's version the banner carries the short plan's four items —
the design question, the hypothesis, the surface, what it leaves out — in
place of product intent, must-not-change and settled decisions, since nothing
about a prototype is settled yet; the tier and the now/next/never calls stay.

That agreed scope **is the oracle**. Write it to a file under
`.agents/reviews/<slug>/` — the script refuses to run without one, and that
directory is the one it keeps ignored. A plan measured only against itself can
be perfectly coherent and still have dropped a requirement the intent called
for.

### The scope exchange — before the plan is written

Astra gets the oracle alone and answers one question: should this exist, and is
the boundary in the right place.

```
S=.agents/reviews/<slug>; mkdir -p "$S"   # write the oracle here, not at the root
node "$P" --kind scope --slug <slug> --oracle $S/oracle-<slug>.md
```

Short enough to run in the foreground — it reads a page, not a plan. Every later exchange is
detached.

David sees its answer **beside mine** before he says go: my own view first, in
my own words, then Astra's, then where we differ.

If it says the work should not exist, or not yet, **that is a product question
for David**, not a finding for me to absorb. Its concerns go on the ledger like
any other.

### Assessing the plan

Write the plan to `docs/plans/PLAN_<SLUG>.md` in the working tree, to the
shape `PLANS.md` gives it (*Two readers, one file*): the *Summary for David*
first, then the detail, with the agreed scope written once as the plan's own
Problem-to-Settled-Decisions sections. **The plan carries no fenced
`plan-oracle` block**: the loop's oracle stays the scope file the gate wrote,
passed with `--oracle` on every exchange, so those sections are free to grow
as planning records what it finds (a fence left in the plan would silently
beat the file) — for a prototype's version,
the short plan `PLANS.md` describes, whose product is the questions file the
`prototype` skill names. Tell David it is drafted and
**keep going** — v1 changes anyway, and waiting buys nothing. He interjects
whenever he likes, and when what he gives is feedback on the plan, I state
my reading of it and revise, without waiting (*David's feedback on the plan*, below).

**Run it detached. An exchange outlives the tool call that starts it.**

```
S=.agents/reviews/<slug>
mkdir -p "$S"          # bash opens the redirects below BEFORE node runs
rm -f "$S/run-<N>.exit"   # a marker left by an earlier attempt reads as THIS
                          # one finishing, instantly, with the wrong status
setsid nohup bash -c 'cd "$1" && node "$1/$2" \
  --kind assess --round <N> --tier <product|sensitive|internal> \
  --plan docs/plans/PLAN_<SLUG>.md --oracle .agents/reviews/<slug>/oracle-<slug>.md \
  > "$3/run-<N>.log" 2>&1; echo $? > "$3/run-<N>.exit"' _ "$PWD" "$P" "$S" &
```

Then wait on `run-<N>.exit` appearing — its existence is the completion signal
and its contents are the status.

**Nothing from the outer shell appears in the program text.** The program is in
single quotes with `$PWD`, `$P` and `$S` passed as arguments (`_` is `$0`, which
`bash -c` consumes). Anything interpolated into a `bash -c` string is re-parsed
by the inner shell, so a checkout path containing `$`, a backtick or a space
breaks or executes; passing values as arguments needs no escaping rule.
Quoting the interpolation is not a fix — it closes one character, not the
class. The failure's signature is an exit marker of `1` with no log.

**The marker is per round AND cleared before launch, and it needs both.**
Naming it per round stops one exchange's marker reading as another's
completion; deleting it stops a retry of the same exchange reading the previous
attempt's marker. Getting this wrong can make the agent relaunch, and two
`strongestCodex` processes then write the same attempt path and both promote it. An
exchange ran about ten minutes at `xhigh` (measured before the pin moved to `high`), and a foreground run that gets cut
off loses the whole exchange. Absolute paths inside the `bash -c`; the working
directory does not survive into the detached child the way you expect. The rest
of the traps are in
[`codex-cli-in-container.md`](../../../.agents/memory/codex-cli-in-container.md).

**The oracle is pinned on the first exchange and checked on every one after.**
It is the gate's scope file, which I also author, so a requirement dropped
from the plan *and* from that file in one sitting would otherwise go unnoticed.
The plan's own sections are not pinned: recording a Preflight result or a
decision there changes nothing the pin reads.
The pin is a mistake catch on a file I author, which is all the rule allows it
to be (`agents-core.md`, *Important product principles*): it is not a defence
against my changing the oracle on purpose. A deliberate change is still
possible, with `--oracle-changed "<why>"` — a requirement David changed, in
his words, or a verification method changed with the property it still
proves, which is mine to settle and record (`agent-working-rules.md`, *A reversible choice proceeds on the recommendation*) — and it is
stamped on the exchange so David reads it. Silence is what is refused.

### Discussing before revising

**A disagreement costs one question, not a round trip through the whole loop.**
No plan edit, no new round, no commit:

**Detached, like every exchange after scope** — it is the same `strongestCodex` process
with the same package, and a foreground run that gets cut off loses it:

```
S=.agents/reviews/<slug>; Q=$S/question-<N>-<M>.txt   # write the question to a
                                                     # file: it is long, and
                                                     # quoting it through the
                                                     # detached shell is where
                                                     # this goes wrong
rm -f "$S/discuss-<N>-<M>.exit"   # same reason as the assessment recipe above
setsid nohup bash -c 'cd "$1" && node "$1/$2" \
  --kind discuss --round <N> --discussion <M> --tier <tier> \
  --plan docs/plans/PLAN_<SLUG>.md --oracle .agents/reviews/<slug>/oracle-<slug>.md --concerns C2,C5 \
  --question "$(cat "$4")" \
  > "$3/discuss-<N>-<M>.log" 2>&1; echo $? > "$3/discuss-<N>-<M>.exit"' _ "$PWD" "$P" "$S" "$Q" &
```

Keyed by round *and* discussion, because `<M>` restarts inside each round — the
script's own output is `round-<N>.discussion-<M>.md` — and cleared before launch,
because a retry reuses the path.

The named concerns render **in full whatever state they are in**, because a
focused question is often about something already settled. The question carries
the evidence, quoted with its origin per the load-bearing-claim rule. Everything
not asked about keeps its state — including questions waiting on David.

Use it when a revision would otherwise be built around an assumption I think is
wrong. Do not use it to relitigate something I simply dislike.

## Four things happen after every exchange, in this order

1. **Relay to David, in plain English, before the revision.** What Astra
   disagrees with, and one line per concern saying what I am doing with it. In
   product English — the outcome, never the mechanism. **This is the moment he
   can stop a revision he disagrees with, and he cannot use it if it arrives
   after the revision.** A clean exchange still gets its readout: that
   independent opinion is the thing he is otherwise reading blind without.

2. **Update the ledger — after every exchange, including one that raised
   nothing.** Every existing entry is carried forward with its reasoning intact,
   its state and my response updated where the exchange moved them, and anything
   new is added with its source. **The file exists after every exchange**,
   because continuity lives in it and the script refuses a later exchange when
   it is absent: an absent ledger reads as *forgotten*, which no check can
   distinguish from *nothing was raised*, so it is mine to answer by writing
   the file. `--no-ledger` is the escape the error names, for the case where
   earlier exchanges genuinely returned nothing and I have not written one.

   **When a discussion changes the OTHER party's position, the `response` says
   so and says why** — not just what I argued. A concern settled because Astra
   withdrew it on new evidence reads, from its state alone, exactly like one I
   talked it out of. The discussion file is named in the next assessment's
   package, so the reasoning is reachable; this keeps the ledger's own line
   honest about which way it went.

   **`[]` is only ever what the file contains while nothing has been raised in
   the loop so far** — never what an exchange writes over entries that exist.
   Overwriting a ledger with `[]` loses its reasoning silently: the script loads
   an empty array happily, and a genuinely empty ledger and an emptied one are
   the same bytes, so the instruction is the only layer that can say it.

3. **State the next action, explicitly.** Nothing in an assessment decides this.

   ````
   ```plan-action
   action: revise
   concerns: C1, C3
   note: C2 for-david, named in the approval readout; C4 withdrawn on the evidence
   ```
   ````

   The vocabulary is `investigate | scope | assess | discuss | revise |
   present-to-david`. **There is no `approve`** — approval is not something this
   loop can do: `present-to-david` ends it, and the start test
   (*Close-out*, item 1) then says whether the Summary goes to him as an
   approval ask or as the notice that the build has started.

4. **Do it.** A revision is class-level: a concern names an instance, the fix
   owes the class. Name the class in the `response` and sweep for siblings
   before revising — a plan-file concern almost always has them.

**There is no stop rule to compute and no round budget.** The loop ends when the
judgement is that nothing more is worth writing, and that judgement is mine,
stated in an action block. Nothing stops the loop for David before
its end: a question the question test makes his (`agent-working-rules.md`,
*Which question is his*) is written into the plan and named in the approval
readout, not asked mid-loop; one that test calls obvious is answered on my
recommendation and listed in the Summary; and a consequence a settled decision reaches is
not asked at all (`agent-working-rules.md`, *A reversible choice proceeds on the recommendation*); a scope addition is taken as *next* and
reported, and only one the plan cannot be correct without asks; a split is
proposed in the plan, and one that changes what he agreed fails the start
test's first line; and a disclosure
question is his (`workstream-tracking.md`, the canonical check). A purely
technical fork between two approaches to agreed behaviour is none of these.

**David's feedback on the plan gets my reading of it stated as its own
paragraph, and the revision with no wait for him to confirm it**
(`claude-core.md`, interaction rule 15). Feedback on a scope, on v1 or any
later version, or on the approval readout is answered by saying what I understood him to mean, in plain English, and
what I changed or will change because of it. The loop carries on, on that
reading, in the same turn: no question, no
question ID and no banner asks him to confirm it, and he corrects it if it is
wrong. The reading is its own statement at the top of the turn's last message,
after the last tool call (text written before the work reaches him
paraphrased), never folded into the revised plan. It is not the relay of
step 1, which reports Astra's concerns.

**An assessment that says it could not do the job is not a clean exchange.** If
Astra says it lacked the repository context, or could not reach something
material, that is mine to supply and re-run — never convergence.

## What never gets settled inside the loop

- **A choice about intended behaviour or a user-facing consequence that no
  settled decision already covers and the question test makes his**
  (`agent-working-rules.md`, *Which question is his*; one it calls obvious I
  answer and list in the Summary). Astra may critique the idea itself, and
  when it does, that goes into the plan as an **item in the approval
  readout, under its question ID (`claude-core.md`, interaction rule 4), carrying its view and mine side by side** — never absorbed into a
  revision, and never a separate mid-loop question; a consequence a settled
  decision reaches is settled with it, and the plan names the decision
  (`agent-working-rules.md`, *A reversible choice proceeds on the recommendation*). **A purely technical design fork is not one of
  these**: two approaches serving the same agreed behaviour are ours to settle
  (the tie-break below). A change to
  how an oracle requirement is verified, keeping the property it proves, is
  such a fork; a change to the requirement is his (same section).
- **Approval of the plan itself, and his own use of the software factory.**
  His — in words on the readout, or by his standing approval when the plan
  passes the start test, which is read off the plan and never agreed between
  Astra and me (*Close-out*, item 1).
- **A scope addition.** Any revision that would introduce a new mechanism — a
  table, a role, a config domain, an endpoint — is taken as *next* and
  reported; it is a question for David only when the plan cannot be correct
  without it.

**A purely technical disagreement that survives investigation and discussion is
mine to settle**, with the reasoning recorded, and Astra is not obliged to
agree. Record it as `settled-over-dissent` and name it in the Summary, whichever way the plan is approved. That
state exists so the decision stays readable and can be revisited if new evidence
arrives.

## The reviewer's identity is pinned

The `strongestCodex` tier from `.agents/machinery.json`, read-only. `--model`,
`--effort` and `--sandbox` are **refused** unless `--unpinned "<why>"` is given,
and the reason is stamped on the exchange — so a loop run against a weaker peer
says so on its own record. `danger-full-access` is refused with or without it.
The pin protects the two things this design exists for: an independent peer,
and one that cannot edit what it is discussing.

## When Astra cannot run

**Sign-in is per session and never stored.** The script exits **2** when there
is none, with the device-code instructions and without running anything. A
session that knew it would plan asked for one as its first action, and one
that became a planning session asked in that turn (`claude-core.md`, *Astra*);
a loop that still finds
none — a restarted container, an unanswered code — gets one before the loop
starts, not mid-exchange:

1. `npm install @openai/codex` in a scratch directory; set `CODEX_BIN`.
2. `$CODEX_BIN login --device-auth </dev/null`, detached — the poller must stay
   alive to collect the token when David approves.
3. Hand David the URL and code as a 🛑 with a push notification, **in the same
   turn**: the code expires in about 15 minutes. The code goes in its own
   fenced code block so he can copy it with one tap; the URL is a clickable
   link in the text, never in a block (`claude-core.md`, *Astra*).

The bundle stays in `$CODEX_HOME` for the container's life. It is never written
to the environment block, never sent through chat, never handed over in a file.
The classifier refuses that write, and **that refusal is the rule working**.

**An exchange that produced no assessment did not happen.** The script reports
it as a FAILED dispatch and writes nothing. Do not count it, and never relay it
to David as "nothing to report".

**If Astra is unreachable**, say so as a 🛑 and stop — do not silently fall back
to assessing my own plan. The manual paste-into-ChatGPT path remains available
as the human fallback, and I say plainly when I am on it.

## Close-out

**Everything reaches David in chat. There is no page** — no Artifact, no HTML,
no link.

1. **The start test, then the Summary in chat.** When the loop's review
   rounds are complete I read the start test's three lines off the finished
   plan beside the scope as he agreed it (`agent-working-rules.md`, *The
   start test*, its only statement), with Astra's concluding reading of the
   same three lines beside mine (`planning-contract.md`, section 7).
   **A plan that passes starts on his standing approval**: the Summary goes
   to him as a 👀 FYI in the turn the build starts, headed `Started on your
   standing approval`, with one line per test line saying what it read, and
   a line where Astra read one differently; nothing waits, and items 4 and 5
   run in that turn. **A plan that fails a line is the approval ask**, as a
   🛑 ask (`claude-core.md`, interaction rule 6) whose first lines name the
   line that failed and why. Either way what he reads is **the plan's Summary, verbatim** — the *Summary for David* section of `PLANS.md`, and nothing else of the plan (a prototype's short plan is shown whole).
   The Summary already carries what will be built and what is excluded, how
   success will be checked, anything still needing his decision — each such
   question under its ID, the same one it carries in the plan's *Questions for
   David* — and any accepted trade-off or tie I settled over a dissent, with
   its practical implication. **His approval of it, in words or standing, approves the whole plan**,
   so before the test I re-read the Summary against the final detail: anything
   that is his and missing from it is added first, and it then fails the
   test's third line. He should not have to
   reconstruct the conversation, or read the detail, to approve or to follow
   what started.
2. `SendUserFile` for the plan document is **on request**, not the default.
3. **A plan is approved by his words or by the start test's pass, and by
   nothing else** — not Astra's
   agreement, not an empty ledger, not a harness nudge after a tool error. When
   unsure whether a line of the test holds, it does not, and the plan goes to
   him. The scope gate
   authorized the loop to *develop* without check-ins; it authorizes the
   build only through that test.
4. **At approval — his words, or the start test's pass — the plan is committed on its feature branch**
   (`claude-core.md` Planning rule 3). Run the canonical
   disclosure check (`workstream-tracking.md`, *Sensitive /
   disclosure-carve-out workstreams*) on the approved text. If it passes,
   take the digest (below), then `git add -f docs/plans/PLAN_<SLUG>.md` —
   `docs/plans/` ignores drafts, so the add is deliberate — commit, and push
   in the same turn, before any implementation commit. The file merges with
   the first increment's PR — or, for a production-phase plan carrying
   `Acceptance lock: required`, with **the acceptance PR, which opens next
   and merges before any implementation PR** (`planning-contract.md`,
   section 9); later increments cite the same file, and an
   amendment David approves is committed the same way, with its new digest
   cited from then on. A branch-regime prototype's plan is committed on its
   `prototype/<feature>` branch. **A plan that fails the check** goes into
   the workstream's draft Project item — the private path that section
   names — in full, and never stays in a working tree alone. Beside the
   file, the oracle is still quoted verbatim into the implementation PR
   body — sanitized instead for a plan that failed the check, saying so and
   naming the private path (`claude-core.md` Pull requests rule 3) — and the harvest comment goes on the workstream issue (a prototype's
   version posts none, so the short plan verbatim in its PR body is its
   record — for a short plan that failed the check, the private item holds
   the full text and the PR body or, in the branch regime, the workstream
   issue carries the sanitized short plan, saying so).
5. **Exchanges run go in the workstream issue's harvest comment.** With no PR,
   that comment is the only place `/maintenance` can read planning cost from.
   A prototype's version posts no harvest comment, so its exchanges-run line
   goes in the issue's State of Play block at approval, where `/maintenance`
   reads it instead.
   A private-path workstream has no public issue, or — where it turned
   sensitive after one opened — a public issue holding only sanitized tracking
   (`workstream-tracking.md`); either way the same trail goes in the draft
   Project item's note.

**The implementation PR's `Oracle source:` line names the plan and its
digest** (`claude-core.md` Pull requests rule 4):

````markdown
Oracle source: PLAN_<SLUG>.md, sha256 <the 64-char digest>, approved by David <YYYY-MM-DD>
````

A plan that started on his standing approval says so in place of the last
clause, and names the day he agreed the scope:

````markdown
Oracle source: PLAN_<SLUG>.md, sha256 <the 64-char digest>, standing approval <YYYY-MM-DD>, scope agreed by David <YYYY-MM-DD>
````

A plan that failed the disclosure check keeps the same line, digest taken at
approval, with `, private path` appended: the file is not committed, and the
digest pins the text the private item holds.

For a prototype's version the line keeps its phase form and carries the
digest beside it, and the body carries the short plan verbatim — sanitized,
saying so, for one that failed the check, with `, private path` appended to
the line as above (rules 3 and 4; the `prototype` skill's ceremony bullet):

````markdown
Oracle source: prototype phase — <feature>, <questions file>; PLAN_<SLUG>.md, sha256 <digest>, approved by David <YYYY-MM-DD>
````

(or, started on his standing approval, the same closing clause as above: `standing approval <YYYY-MM-DD>, scope agreed by David <YYYY-MM-DD>`)

**Take the digest from the plan file as it stands at the moment David approves
it** — `sha256sum docs/plans/PLAN_<SLUG>.md` — and never by copying an
exchange's `planSha256`. Agreed edits reach David without another assessment,
so the last exchange's digest can predate the plan he approved, and nothing
would catch it — outside the acceptance lock nothing parses the line, and a
reviewer recomputes it against the committed file (item 4) only if they
think to; under it, the gate checks only that the manifest admitted the
digest, which a wrong digest at admission would pass. A wrong digest is worse than
none, because the line claims to pin what he approved.

An exchange's `planSha256` still identifies what *that exchange* assessed, which
is a different and still useful fact.

**What the line does not establish: that the plan was approved, either way.** It records which
text the PR claims was approved, so a plan-backed PR cannot silently claim an
approval it never names. Where the acceptance lock is enabled
(`planning-contract.md`, section 9), the review gate parses it to find the plan's manifest and checks the digest is one the
manifest admitted, which still says nothing about approval; elsewhere nothing
checks it but a reviewer reading it. The real
boundary is item 3 above — an operating instruction, with nothing mechanical
gating it.

## The workstream issue

### First: make sure it exists

**A label transition needs an issue to carry it.** The loop opens no PR, so the
issue is the *only* spine this work has until an implementation PR exists. Do
this at the scope gate, before the first label below is touched:

0. **First ask whether this work may have a public issue at all.** Sensitive and
   disclosure-carve-out work — anything the canonical disclosure check names
   (`workstream-tracking.md`, *Sensitive / disclosure-carve-out workstreams*,
   referenced here and never restated) —
   **never becomes a public issue**. It is a **private draft Project item**
   instead: create or reuse that, and skip steps 2 and 3 entirely.

   **It runs before the others, not alongside them**: steps 2 and 3 both end in
   a public issue, and the title alone can carry what the carve-out protects.
   When it is unclear, treat it as sensitive and ask David. An unnecessary
   draft item costs nothing; a public issue cannot be unpublished.
1. **The issue may already exist** at `stage:planning`. Nothing to do. A
   feature just flipped from prototype phase arrives here this way: the
   `prototype` skill relabels its existing issue to `stage:planning` before
   this loop starts ([`workstream-tracking.md`](../../../docs/ai-context/workstream-tracking.md),
   *Promotion is a real operation*), so a flip never reaches step 3. A
   **later prototype version David asked a loop for** arrives the same way:
   the `prototype` skill relabels the feature's existing issue from
   `stage:coding` to `stage:planning` / `waiting:david` before this loop
   starts, exactly as at the flip minus the registry change, so the issue is
   reused rather than duplicated. A prototype's **first version** has no
   special entry: its issue is a `queue:` item or nothing, so steps 2 and 3
   promote or open it like any feature's, and the plan's approval, his or
   standing, returns it to `stage:coding` (below).
2. **Otherwise check the backlog first**, per
   [`workstream-tracking.md`](../../../docs/ai-context/workstream-tracking.md).
   This may be exactly a `queue:`-labeled item David is now starting. If a
   matching backlog issue exists, **promote it** — drop `queue:`, add the full
   label set — rather than opening a second issue for the same work.
3. **Only when no backlog match exists**, open a new one with the full initial
   label set (`stage:planning`, `waiting:david`, `mode:feature`) **and** a State
   of Play block. An issue without those labels is invisible to `/status-all`
   and to the board's sync Action.

### Then: keep its labels current

- **The scope banner posts** (and at the scope exchange's hand-over) →
  `waiting:david`.
- **David agrees the scope** → `waiting:claude`, and it stays there while
  the loop runs. **There is no `waiting:codex` state**: an exchange is a local
  process I am waiting on, so I am the holder through every exchange.
- **The plan passes the start test** (*Close-out*, item 1) → straight to
  `stage:coding`, `waiting:claude`, in the turn the build starts; it never
  holds `stage:plan-approval` or `waiting:david`.
- **The plan fails a line and the approval ask posts** →
  `stage:plan-approval`, `waiting:david`.
- **David approves** → `stage:coding`, `waiting:claude`.

### And at approval, his or standing, if the plan ships in phases: write the checklist

**This is this loop's one phase obligation, and nothing else performs it.**
`workstream-tracking.md`'s ownership table assigns the Phases checklist to this
skill by name, at exactly this moment; there is no second trigger that would
catch a miss.

At the approval of a **phased** plan — David's words, or the start test's pass — write the **Phases checklist** into the
parent workstream issue's body, with *every* phase listed and each marked `not
yet opened`. Writing only the phases that start immediately defeats the point:
the checklist is the sole durable record of what the feature still owes, and a
phase absent from it is one `/next` cannot see.

**This loop never opens a phase sub-issue itself, for any phase, including the
first.** Its lifecycle ends at this approval handoff and does not run again for
phase 2 onward, so putting phase-opening here would work by accident for phase 1
and silently fail for every phase after it.

**A split is proposed to David, never declared silently**: phases the scope
he agreed already holds pass the start test, and a split it does not hold
fails the first line and goes to him. The checklist is
written *after* the phased shape is approved, either way.

## What this skill no longer does

None of these exists any more; a retired instruction that is still readable is one an agent follows, so they are not described here.

| Retired | Replaced by |
|---|---|
| The `[PLAN REVIEW]` PR, its branch, its body template, the findings ledger | A local Markdown assessment and a chat readout |
| Round counting from GitHub, the round-check receipt, the trigger guard | Exchanges are read from `.agents/reviews/<slug>/`; nothing counts them against a cap |
| `review-budget.mjs` / `review-loop-record.mjs` | Gone everywhere; `--tier` survives, naming what is downstream |
| The disclosure gate on the plan's review PR | The disclosure check at approval, before the plan is committed (*Close-out*, item 4) |
| "The plan is never published" | The plan is committed on its feature branch after the disclosure check |
| The three-round minimum, the fresh-lens stop condition, the adjudicator | The loop ends on a judgement I state |
| The JSON schema and its re-ask | Markdown, and nothing parses it |
| `convergence()` and the computed stop rule | The `plan-action` block |
| Prior findings as ids, titles and dispositions | The concern ledger, with the reasoning intact and its source named |
| Reconcile-every-prior-or-be-rejected | The ledger is mine; Astra's silence closes nothing |
| A fresh lens every round; late findings auto-downgraded | An angle when it addresses a credible gap; consequence judged whenever discovered |
| The `internal` tier's critical-flaw threshold | The Worth rule, applied to what is actually downstream |
| The Artifact page | Chat: a readout per exchange, the plan's Summary at approval (`PLANS.md`, *Summary for David*) |
| The fenced `plan-provenance` block and its parser | The PR body's `Oracle source:` line |
