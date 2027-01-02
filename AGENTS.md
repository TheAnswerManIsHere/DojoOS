# DojoOS Agent Instructions

> Routing file for AI agents. The cross-agent working contract — how to
> behave, plan, review and ship — is in
> [`.agents/core/agents-core.md`](.agents/core/agents-core.md) and applies in
> full. **Read it first.** This file covers what is specific to DojoOS:
> where its truth lives and how to build and test it.

## Ring David's phone before you stop

**If you are the agent building for David** (Codex or Neon; not a reviewer, an
assessor or a subagent, and not Claude Code, whose hook does this): your final
message reaches nobody's phone by itself, and nobody will remind you. He puts
the device down and waits to be rung. So, before every final message that
**needs anything from him** (a decision, an approval, an action, a blocker) or
**finishes the work he asked for**:

1. Give the message one of these lines, on its own line, exactly in this shape:
   `🛑 **NEED YOU** — <one-line ask>` or `✅ **PLAN DONE** — <what finished>`.
   An answer to a question of his carries neither.
2. Run this with the whole message in place of the second line, `Neon` in
   place of `Codex` if that is you, and network access allowed:

   ```
   NODE_USE_ENV_PROXY=1 node scripts/needs-you-alert.mjs --builder Codex <<'MESSAGE'
   <your final message>
   MESSAGE
   ```
3. Read what it prints. `Rung` means his phone rang. If he was not alerted,
   fix the cause or say so in the message. Then send the message.

Keep private links, customer data and credentials out of that one line: it
appears on a lock screen. The full rule is `agents-core.md`, *Ringing David*.

## Project context

- Before any product work: [`docs/ai-context/product-brief.md`](docs/ai-context/product-brief.md)
  and [`docs/ai-context/architecture.md`](docs/ai-context/architecture.md).
- Before re-raising a choice: [`docs/ai-context/decisions.md`](docs/ai-context/decisions.md).
- Words with a fixed meaning (brick, cut, revision, resolved EDL):
  [`docs/ai-context/glossary.md`](docs/ai-context/glossary.md).
- Environment: [`docs/ai-context/replit-environment.md`](docs/ai-context/replit-environment.md)
  and [`docs/ai-context/codex-environment.md`](docs/ai-context/codex-environment.md).

## What the shared rules ask this repo

Answered in [`docs/ai-context/overlay-declarations.md`](docs/ai-context/overlay-declarations.md).

## Setup, verification, and the CI gate

```
pnpm install
pnpm run typecheck
pnpm --filter @workspace/web lint
node --test scripts/__tests__/*.test.mjs
node scripts/check-uat-format.mjs
```

CI runs all of these on every pull request
([`.github/workflows/ci.yml`](.github/workflows/ci.yml)), and the Build job
also migrates a Postgres service and runs every package's `test` script and
the web package's `test:journeys` (the step-0 journeys, including a Chromium
walk of the screens) against it. Anything needing ffmpeg, real storage or the
running deployment is verified in the Repl, per
[`docs/tests/TESTING.md`](docs/tests/TESTING.md).
