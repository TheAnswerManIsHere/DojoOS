<!-- SYNCED FROM KITT — do not edit in a consumer repo. Local edits are overwritten by the next sync and their reasoning is lost; change KITT instead. -->

# Finding which test actually failed in CI — read the whole log, not its tail

**The problem.** A job's log ends with the noise of its service containers —
hundreds of lines of expected errors from tests that exercise failure paths —
so its tail never reaches the `not ok N - <test name>` lines in the middle.

**What to do.** Read the whole log and search it. This works from bash in a
cloud session (measured 2026-12-27, on a private repository too):

```bash
gh api repos/{owner}/{repo}/actions/jobs/{job_id}/logs > "$SCRATCH/job.log"
grep -n -E "not ok [0-9]+ - |^.{29} +[0-9]+\) |Error:" "$SCRATCH/job.log"
```

A job's id comes from `gh api repos/{owner}/{repo}/actions/runs/{run_id}/jobs`.
An empty file is a failed read, not a log without failures.

**Before concluding "unrelated flake": trace imports, don't grep the file.**
A zero direct-reference count proves nothing. Most integration tests here import
`createApp` from `app.ts`, which pulls the `routes` barrel, whose top-level
imports included `videos.ts` and `videoJobs.ts` when this was written (both
since deleted with video) — so a change in any barrel-imported route module is
reachable from a test that never names it, and an import-time or shared-state
regression would look "unrelated" by grep. Follow the actual import chain from
the failing file until it either reaches a changed module or bottoms out in
leaves. (Worked example: `cliJobPoller.test.ts` imports only
`lib/cliJobPoller.js` plus db/schema/drizzle — genuinely shallow, no barrel, so
that one *was* unrelated. Which the grep also said, but for no good reason.)

A test failing twice on different commits is not automatically your regression,
but it does end the flake explanation until you can point at a mechanism (a thin
timing margin, a shared fixture) rather than a shrug.

**Reproduce with the runner's real invocation** — `node --import tsx/esm`, per
`run_files` in `scripts/lib/test-db.sh`. Without it you get
`ERR_MODULE_NOT_FOUND`, which renders as a test failure and is not one. That
produced a "5/5 failed under load" result that meant nothing.

**Reference:** PR #498, issue #508, PR #509 round 1. Until 2026-11-30 no route from bash
reached the log, and this note said so; KITT #358 changed it.
