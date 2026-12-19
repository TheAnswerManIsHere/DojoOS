// SYNCED FROM KITT — do not edit in a consumer repo. Local edits are overwritten by the next sync and their reasoning is lost; change KITT instead.
// The Shell's own parsers and CLI. The decision is tested through the review
// gate, in review-gate.test.mjs, where it is enforced.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { globToRegExp, parsePlan, parseOracle, parseAcceptanceLine, parseOverlay, cli, lockHash, gitTree, judgeTest } from "../acceptance-lock.mjs";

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

// A pending test as @playwright/test 1.59.1's JSON reporter actually writes
// it (test.fail(), an assertion inside test.step("PI-1 obligation")): the
// result's error carries the message plus a source snippet, the step's the
// message alone. Recorded 2026-12-19 for the finding on Overhypeme#2051.
const REAL_PENDING = JSON.parse(String.raw`{"expectedStatus":"failed","status":"expected","annotations":[{"type":"fail","location":{"file":"/tmp/claude-0/s/669896535012/scratchpad/pw/ob.spec.ts","line":3,"column":8}}],"results":[{"status":"failed","errors":[{"message":"Error: the share button\n\n\u001b[2mexpect(\u001b[22m\u001b[31mreceived\u001b[39m\u001b[2m).\u001b[22mtoBe\u001b[2m(\u001b[22m\u001b[32mexpected\u001b[39m\u001b[2m) // Object.is equality\u001b[22m\n\nExpected: \u001b[32m2\u001b[39m\nReceived: \u001b[31m1\u001b[39m\n\n  4 |   await test.step(\"log in\", async () => {});\n  5 |   await test.step(\"PI-1 obligation\", async () => {\n> 6 |     expect(1, \"the share button\").toBe(2);\n    |                                   ^\n  7 |   });\n  8 | });\n  9 |\n    at /tmp/claude-0/s/669896535012/scratchpad/pw/ob.spec.ts:6:35\n    at /tmp/claude-0/s/669896535012/scratchpad/pw/ob.spec.ts:5:3","location":{"file":"/tmp/claude-0/s/669896535012/scratchpad/pw/ob.spec.ts","column":35,"line":6}}],"steps":[{"title":"log in","steps":[]},{"title":"PI-1 obligation","error":{"message":"Error: the share button\n\n\u001b[2mexpect(\u001b[22m\u001b[31mreceived\u001b[39m\u001b[2m).\u001b[22mtoBe\u001b[2m(\u001b[22m\u001b[32mexpected\u001b[39m\u001b[2m) // Object.is equality\u001b[22m\n\nExpected: \u001b[32m2\u001b[39m\nReceived: \u001b[31m1\u001b[39m","location":{"file":"/tmp/claude-0/s/669896535012/scratchpad/pw/ob.spec.ts","column":35,"line":6}},"steps":[]}]}]}`);

test("a real reporter's pending failure is read as inside its obligation step", () => {
  const res = REAL_PENDING.results[0];
  assert.notEqual(res.errors[0].message, res.steps.find((s) => s.title === "PI-1 obligation").error.message, "the fixture keeps the reporter's two shapes");
  assert.equal(judgeTest("PI-1", "pending", REAL_PENDING), null);
  // A second, unrelated error still fails it.
  const stray = structuredClone(REAL_PENDING);
  stray.results[0].errors.push({ message: "TypeError: cannot read properties of undefined", location: { file: "/x/ob.spec.ts", line: 9, column: 1 } });
  assert.match(judgeTest("PI-1", "pending", stray), /outside its obligation step: TypeError/);
  // An error in another step, with the obligation step clean, fails it too.
  const outside = structuredClone(REAL_PENDING);
  const ob = outside.results[0].steps.find((s) => s.title === "PI-1 obligation");
  outside.results[0].steps.find((s) => s.title === "log in").error = ob.error;
  delete ob.error;
  assert.match(judgeTest("PI-1", "pending", outside), /outside its obligation step/);
});
