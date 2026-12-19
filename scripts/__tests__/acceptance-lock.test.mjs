// SYNCED FROM KITT — do not edit in a consumer repo. Local edits are overwritten by the next sync and their reasoning is lost; change KITT instead.
// The Shell's own parsers and CLI. The decision is tested through the review
// gate, in review-gate.test.mjs, where it is enforced.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { globToRegExp, parsePlan, parseOracle, parseAcceptanceLine, parseOverlay, cli, lockHash, gitTree } from "../acceptance-lock.mjs";

test("globs match repository paths", () => {
  const re = globToRegExp("artifacts/**");
  assert.ok(re.test("artifacts/overhype-me/src/a.ts"));
  assert.ok(!re.test("docs/a.md"));
  assert.ok(globToRegExp("lib/*.ts").test("lib/a.ts"));
  assert.ok(!globToRegExp("lib/*.ts").test("lib/x/a.ts"));
  assert.ok(globToRegExp("**/*.spec.ts").test("a/b/c.spec.ts"));
  assert.ok(globToRegExp("**/*.spec.ts").test("c.spec.ts"));
});

test("a plan's items come from its Product Intent and Must Not Change sections only", () => {
  const p = parsePlan("# P\n\nAcceptance lock: required\n\n## Product Intent\n- PI-1 [increment 1]: a\n- **PI-2** [increment 2]: b\n\n## Must Not Change\n- MNC-1: c\n\n## Testing Plan\n- PI-3 [increment 1]: not an item\n");
  assert.equal(p.lockRequired, true);
  assert.deepEqual(p.items, [{ id: "PI-1", increment: 1 }, { id: "PI-2", increment: 2 }, { id: "MNC-1", increment: null }]);
  assert.equal(parsePlan("# Old plan\n\n## Product Intent\n- the old way\n").lockRequired, false);
  assert.match(parsePlan("## Product Intent\n- PI-1 [increment 1]: a\n- PI-1 [increment 1]: b\n").problems[0], /twice/);
});

test("the Oracle source line resolves to its kinds", () => {
  const d = "f".repeat(64);
  assert.deepEqual(
    { ...parseOracle(`Oracle source: PLAN_X.md, sha256 ${d}, approved by David 2026-12-19`), text: undefined },
    { kind: "plan", file: "PLAN_X.md", plan: "docs/plans/PLAN_X.md", name: "PLAN_X.md", digest: d, private: false, text: undefined },
  );
  assert.equal(parseOracle(`Oracle source: PLAN_X.md, sha256 ${d}, private path`).private, true);
  assert.equal(parseOracle("Oracle source: no plan").kind, "none");
  assert.equal(parseOracle("Oracle source: bugfix Tier B").kind, "bugfix");
  assert.equal(parseOracle("Oracle source: prototype phase — share, questions file x").kind, "prototype");
  assert.equal(parseOracle("Oracle source: scope agreed in #370").kind, "issue");
  assert.equal(parseOracle("Oracle source: vibes").kind, "unknown");
  assert.equal(parseOracle("no line here"), null);
  assert.deepEqual(parseAcceptanceLine("x\nAcceptance: share increment 2\n"), { feature: "share", increment: 2 });
  assert.equal(parseAcceptanceLine("Acceptance: share"), null);
});

test("an incomplete overlay declaration is a problem, not a silent off", () => {
  const o = parseOverlay("## Acceptance lock\n\n- Acceptance lock: enabled\n- Product paths: `app/**`\n");
  assert.equal(o.enabled, true);
  assert.equal(o.problems.length, 3);
});

test("CLI: `hash` prints the lock of a revision, the same as the gate computes", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lock-cli-"));
  const g = (...a) => execFileSync("git", a, { cwd: dir, encoding: "utf8" }).trim();
  g("init", "-q", "-b", "main");
  g("config", "user.email", "t@example.com");
  g("config", "user.name", "t");
  fs.mkdirSync(path.join(dir, "docs/ai-context"), { recursive: true });
  fs.mkdirSync(path.join(dir, ".agents/acceptance"), { recursive: true });
  fs.mkdirSync(path.join(dir, "e2e"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs/ai-context/overlay-declarations.md"), "## Acceptance lock\n\n- Acceptance lock: enabled\n- Product paths: `app/**`\n- Acceptance fixture: `e2e/fixture.ts`\n- Evidence workflow: `Build`\n- Evidence artifact: `acceptance-results`\n");
  fs.writeFileSync(path.join(dir, ".agents/acceptance/share.json"), JSON.stringify({ feature: "share", plan: "docs/plans/PLAN_SHARE.md", digests: ["a".repeat(64)], builtThrough: 0, items: { "PI-1": { increment: 1, state: "pending", tests: [{ file: "e2e/share.spec.ts", title: "PI-1 shares" }] } } }));
  fs.writeFileSync(path.join(dir, "e2e/share.spec.ts"), "test()\n");
  fs.writeFileSync(path.join(dir, "e2e/fixture.ts"), "fixture\n");
  g("add", "-A");
  g("commit", "-q", "-m", "x");
  const out = [];
  assert.equal(cli(["hash", "--ref", "HEAD"], { root: dir, out: (s) => out.push(s) }), 0);
  const overlay = parseOverlay(fs.readFileSync(path.join(dir, "docs/ai-context/overlay-declarations.md"), "utf8"));
  const h = lockHash(gitTree(dir, "HEAD"), overlay);
  assert.match(out[0], new RegExp(`^${h} \\(lock ${h.slice(0, 7)}\\) at [0-9a-f]{40}$`));
  fs.rmSync(path.join(dir, "docs/ai-context/overlay-declarations.md"));
  g("commit", "-qam", "off");
  out.length = 0;
  cli(["hash", "--ref", "HEAD"], { root: dir, out: (s) => out.push(s) });
  assert.match(out[0], /^disabled/);
  assert.equal(cli(["nonsense"], { root: dir, out: () => {} }), 2);
});
