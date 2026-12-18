---
name: grilling
description: Grill David relentlessly about a plan, decision, or idea. Use when he wants to stress-test his thinking, or uses any 'grill' trigger phrases.
---

<!-- SYNCED FROM KITT — do not edit in a consumer repo. Local edits are overwritten by the next sync and their reasoning is lost; change KITT instead. -->

Interview the user relentlessly until you reach a shared understanding. Map this as a **design tree**: every decision branches into the decisions that hang off it.

Work the tree in **rounds**. The **frontier** is every decision whose prerequisites are already settled: the questions you can ask _now_ without guessing at answers you haven't heard yet. Ask the whole frontier in one round: number each question and give your recommended answer. Then wait for the user's answers before the next round.

Format a round like so:

```
❓ **Q1** - **<question title>**: <question body, might be multiple paragraphs, including multiple choices>

➡️ <your recommended answer>

---

❓ **Q2** - **<question title>**: <question body, might be multiple paragraphs, including multiple choices>

➡️ <your recommended answer>
```

Each round the user answers reshapes the tree: settled decisions push the frontier outward and unblock questions that depended on them. Recompute the frontier and ask the next round. A question whose answer depends on another question still open in this round belongs to a _later_ round, not this one.

Finding _facts_ is your job, never the user's. When a frontier question needs a fact from the environment (filesystem, tools, etc.), dispatch a sub-agent to find it; don't ask the user for anything you could look up yourself. Don't block on it: a running exploration is an unsettled prerequisite, so only the questions downstream of it wait for the sub-agent to report; ask the rest of the frontier now. The _decisions_ are the user's: put each to them and wait.

The session is done when the frontier is empty: every branch of the design tree visited, nothing left silently assumed. Do not act on it until the user confirms you have reached a shared understanding.

## Local adaptations

Vendored from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT); the body above is upstream verbatim. Local rules that govern how it runs here:

- **The interviewee is David.** Every question carries its static ID (Q1, Q2, …), the house rule (`claude-core.md`, interaction rule 4) — never a letter, and the numbering is the session's, not the grilling's own.
- **One question per turn** (David, 2026-09-26). Upstream's "ask the whole frontier in one round" is overridden here: I ask a single question, wait for the answer, then ask the next. The frontier is still computed the same way; what changes is delivery order, so the question that gates the most downstream decisions goes first. Measured: a 13-question round on the DojoOS brief was "way too difficult to answer in this format", and a second round of seven plus eight carried-over one-liners got no answers at all. A question still carries its recommended answer and the numbering continues across turns, so a later reference to Q7 is unambiguous.
- **Keep each question body to a few short sentences**: the issue, the options, the ramification of each. The most-reported failure of this skill upstream is three-paragraph questions causing decision fatigue — and terse, decidable-at-a-glance asks are exactly what `CLAUDE.md`'s banner rule already demands.
- **A round that ends the turn waiting on David's answers is a blocking ask** — `claude-core.md` interaction rule 6 applies, every round: the `PushNotification` call, and the alert hook's one ring, which a ❓ round earns by closing on a `🛑 **NEED YOU** — answer Q<n> above` line at the start of its own line, since a Q-block alone carries no shape the hook reads (until 2026-11-04 it rang through the retired footer's `Next: stopped` form).
- **Sub-agent dispatch obeys the standing delegation caps.** Upstream's "dispatch a sub-agent" for environment facts is subordinate to `CLAUDE.md`'s rule that work finishable in a handful of tool calls is never delegated: a file read, a grep, a quick lookup happens directly in the main loop between rounds. A sub-agent is for a genuinely substantial, self-contained investigation only. The don't-block-the-frontier rule applies the same either way — an unfinished lookup just holds back its downstream questions.
- **Each answer of David's gets my reading of it stated, then the next question; and no "shared understanding" is put to him to confirm** (`claude-core.md`, interaction rule 15). Upstream's closing line, "Do not act on it until the user confirms you have reached a shared understanding", does not run as a confirmation here: at the end I state what I took from the session, and the standing ceremony below is what gates the work.
- **The standing ceremony is what gates the work.** A grilling session's output feeds the normal flow (scope-of-work gate, plan, plan-review loop, or bugfix mode as the request's shape dictates — or the `prototype` skill, for a feature David has declared prototype phase, where a grilling about it is the pre-plan conversation of its first version and feeds that version's short plan and questions file — `working-modes.md`, *The prototype phase, per feature*); shared understanding here is never plan approval, which is his words or his standing approval on the start test (`agent-working-rules.md`, *Plan-before-implementation rule*).
