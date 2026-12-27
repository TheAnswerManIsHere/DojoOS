---
name: From bash, GitHub is reached with `gh api` (REST)
description: In a cloud session `gh api` is the route for every GitHub read and write the session is permitted; `gh pr`, `gh issue`, GraphQL and Node `fetch` do not. A refused call inside a poll loop does not fail, it sleeps and looks exactly like "still waiting", so an error or an empty answer is unknown, never "no change".
---

<!-- SYNCED FROM KITT — do not edit in a consumer repo. Local edits are overwritten by the next sync and their reasoning is lost; change KITT instead. -->

# GitHub from bash is `gh api`, and an empty answer is not an answer

## What works

Since about 2026-11-30 cloud sessions have no GitHub MCP server, and
`gh api` with REST paths is the route: pull requests, check runs, job logs,
issues, labels, comments, merges, workflow dispatches. This file's name is from
before then, when nothing in bash reached GitHub; it is kept so links hold.

| From bash | Result |
| --- | --- |
| `gh api repos/{owner}/{repo}/...` | works |
| `gh pr`, `gh issue`, `gh api graphql` | refused by the proxy |
| `curl` to `api.github.com` REST | 200 for a repository the session has, 403 for any other, a new name of the same repository included (measured 2026-12-27); prefer `gh api`, which reports a refusal as a failed command |
| Node `fetch` without `NODE_USE_ENV_PROXY` | 403: it bypasses the proxy (measured 2026-12-27) |

- What only GraphQL offers has a REST path of the proxy's own, under
  `repos/{owner}/{repo}/pulls/{n}/ccr/`: `review_threads`,
  `comments/{comment_id}/resolve`, `ready_for_review`, `convert_to_draft`,
  `auto_merge`.
- `--paginate` can stop silently after one page. Page with
  `per_page=100&page=N`.
- Some paths are refused whatever the token holds: settings, environments,
  secrets, variables. A refusal there is the boundary, not something to route
  around.

A skill or a note that still names an `mcp__github__` tool or a bare method
such as `pull_request_read` means the same read through `gh api`.

## Why an empty answer is never "no change"

Inside a pipeline a refused call does not look refused. It prints a short JSON
error, and a `grep -c` over that returns `0`:

```bash
# Looks like a CI wait. Exits at once, or never, and mentions GitHub in neither case.
until [ "$(curl -sS ".../check-runs" | grep -c '"status": "in_progress"')" = "0" ]; do
  sleep 25
done
```

On 2026-08-16 every wait in a long session was a pure sleep built like this.
They seemed to work because CI had finished by the time each one ended; the one
that had not cost 12 silent minutes on a pull request green for 25, and David
asked "are you stuck?".

So a wait reads a field that must be there, such as `total_count` or
`.status`, and a missing one is reported as *unknown*. **Never describe a wait
as having verified something it could not observe.** If the loop only slept, say
it slept.
