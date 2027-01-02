# DojoOS — the Codex environment

Codex reviews pull requests through its GitHub connector and, when asked,
runs in a cloud sandbox from this repository.

- **What a sandbox needs:** Node 20+, pnpm, and for worker code ffmpeg. No
  database is available there; anything needing Postgres is verified in
  the Repl instead.
- **What runs there:** `pnpm install`, `pnpm run typecheck`, the web lint,
  and KITT's node test suites (`node --test scripts/__tests__/`).
- **Setup script:** none yet. One is added when a Codex task first needs
  more than the list above.

## When David builds with Codex from its app

A task starts in `/workspace`, one folder above the checkout, so Codex does not
load this repository's `AGENTS.md` by itself. It can also start on an old copy
of the repository, and the environment's Start skill text does not reach it.
What works, tested from the iPad app in KITT on 2027-01-01, is a file the
environment holds at `/workspace/AGENTS.md`, outside the repository, where
`<folder>` is the checkout's folder name:

```
# Before anything else, in every task
1. The repository is /workspace/<folder>. If its working tree is clean, run there: git fetch origin main && git merge --ff-only FETCH_HEAD. Do this even when the task says not to change files. If it fails, do not force it; say so in your reply.
2. Read all of /workspace/<folder>/AGENTS.md and every file it tells you to read. They are your instructions for the whole task.
3. Before your final message, follow the section "Ring David's phone before you stop" in that file. If you need David to choose, answer or do anything, that section applies.
```

The environment's install script recreates it when it is missing. A change to
an environment reaches new tasks only after **Republish**. The alert also needs
`PUSHOVER_APP_TOKEN` and `PUSHOVER_USER_KEY` in the environment's protected
settings and `api.pushover.net` among its allowed hosts.
