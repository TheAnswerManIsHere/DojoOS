// SYNCED FROM KITT — do not edit in a consumer repo. Local edits are overwritten by the next sync and their reasoning is lost; change KITT instead.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { deflateRawSync } from "node:zlib";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  decide as decideAs, evaluate as evaluateAs, client, prNumber, sameCommit, exemptClass, parseAssessment, findingsRounds, WAIVER_LABEL, CONTEXT, unzip, watchMain as watchMainAs, reconcileMain, route, readTested,
} from "../review-gate.mjs";
import { parseOverlay, lockHash, lockedChanges, lockedDiffHash, treeOf, AUDIT_LABEL, MAIN_LABEL } from "../acceptance-lock.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const CODEX = { login: "chatgpt-codex-connector[bot]" };
const OWNER = { login: "TheAnswerManIsHere" };
// The repository sits in an organization, `o`, whose configuration names the
// person it trusts, unless a test says otherwise.
const configured = (root, config) => ({ root, read: () => (config ? JSON.stringify({ repo: "o/r", ...config }) : null) });
const ORG = configured("org", { trustedLogin: OWNER.login });
const decide = (facts) => decideAs({ trusted: OWNER.login, ...facts });
const evaluate = (args) => evaluateAs({ io: ORG, ...args });
const watchMain = (args) => watchMainAs({ io: ORG, ...args });

const findingsReview = (id, sha, at) => ({
  id, user: CODEX, submitted_at: at, state: "COMMENTED",
  body: `<!-- codex-review-receipt:v1 -->\n\n### 💡 Codex Review\n\nHere are some automated review suggestions for this pull request.\n\n**Reviewed commit:** \`${sha}\`\n`,
});
const assessment = (who, round, sha, ids, at, { followUp, failed } = {}) => ({
  id: Math.floor(Math.random() * 1e9), created_at: at, user: OWNER,
  body: failed
    ? `## ${who} — round ${round}: **dispatch failed**\n\nNo independent assessment from ${who} exists for this round: timeout.`
    : `## ${who} — round ${round}${followUp ? `, follow-up ${followUp}` : ""}\n\n*Assessed at \`${sha}\` · findings ${ids.map((i) => `\`${i}\``).join(", ")} · requested \`x\` at \`xhigh\`*\n\nOracle met at this head: no\n\nBody mentioning findings \`999\` elsewhere.`,
});
const pushes = (from, ...events) => ({ from, events: events.map(([at, after, type = "push"]) => ({ type, at, before: "0", after })) });

// Overhype.me PR #915 — Image tracing, increment 2: the regression record
// (findings review 01:56:30, push 02:00:12, clean receipt 02:03 as an issue
// comment, assessments 03:16). Ids and times as read from GitHub.
const pr915 = () => ({
  body: "## Summary\n...\nWorkstream: #912\n",
  labels: [],
  reviews: [
    findingsReview(5852633202, "139cadbd65", "2026-11-11T01:56:30Z"),
    { id: 5852668693, user: OWNER, submitted_at: "2026-11-11T02:00:20Z", body: "" },
  ],
  reviewComments: [
    { id: 4533006674, pull_request_review_id: 5852633202 },
    { id: 4533006667, pull_request_review_id: 5852633202 },
    { id: 4533100000, pull_request_review_id: 5852668693 },
  ],
  comments: [
    { id: 1, created_at: "2026-11-11T02:03:00Z", user: CODEX, body: "<!-- codex-review-receipt:v1 -->\n\nCodex Review: Didn't find any major issues.\n\n**Reviewed commit:** `8cbfd3837e`\n" },
    assessment("Astra", 1, "139cadbd65e521b8a8feb166715c75724cea4be6", ["4533006674", "4533006667"], "2026-11-11T03:16:22Z"),
    assessment("Fable", 1, "139cadbd65e521b8a8feb166715c75724cea4be6", ["4533006674", "4533006667"], "2026-11-11T03:16:49Z"),
  ],
  pushes: pushes("2026-11-10T22:37:47Z",
    ["2026-11-10T22:37:47Z", "b1182a0", "branch_creation"],
    ["2026-11-11T01:48:46Z", "139cadb"],
    ["2026-11-11T01:57:57Z", "9e438b1"],
    ["2026-11-11T02:00:12Z", "8cbfd38"]),
});

test("#915's real sequence passes once both assessments exist, noting both early pushes (amendment 1)", () => {
  const r = decide(pr915());
  assert.equal(r.state, "success", r.lines.join("\n"));
  assert.equal(r.description, "1 findings round assessed; 2 pushes preceded their assessments (noted)");
  assert.ok(r.lines.some((l) => /Note: push `9e438b1` at 2026-11-11T01:57:57Z preceded the Astra and Fable assessments \(noted, not failing/.test(l)));
  assert.ok(r.lines.some((l) => /Note: push `8cbfd38`/.test(l)), "the 02:00 push is listed too");
  assert.ok(!r.lines.some((l) => /waiver/i.test(l)), "no waiver is asked for a push");
});

// Overhype.me PR #1263's shape: an unrelated commit pushed 24 seconds after
// the findings review, both assessments posted after it. David waived it and
// asked that the gate stop needing him to (2026-11-25).
test("#1263's shape passes with one note (amendment 1)", () => {
  const r = decide(oneRound([
    assessment("Astra", 1, "aaaaaaaaaa", ["11", "12"], "2026-01-01T01:10:00Z"),
    assessment("Fable", 1, "aaaaaaaaaa", ["11", "12"], "2026-01-01T01:11:00Z"),
  ], { pushes: pushes("2026-01-01T00:00:00Z", ["2026-01-01T00:00:00Z", "aaaaaaa", "branch_creation"], ["2026-01-01T01:00:24Z", "fffffff"]) }));
  assert.equal(r.state, "success", r.lines.join("\n"));
  assert.equal(r.description, "1 findings round assessed; 1 push preceded its assessments (noted)");
  assert.ok(r.lines.some((l) => /Note: push `fffffff` at 2026-01-01T01:00:24Z preceded the Astra and Fable assessments/.test(l)));
});

test("#915 before the assessments existed fails as missing", () => {
  const f = pr915();
  f.comments = f.comments.slice(0, 1);
  f.pushes.events = f.pushes.events.slice(0, 3);
  const r = decide(f);
  assert.equal(r.state, "failure");
  assert.match(r.description, /Astra and Fable missing/);
  assert.ok(r.lines.some((l) => /Note: push `9e438b1`/.test(l)), "an early push is still noted on a failing round");
  assert.ok(r.lines.some((l) => /post the missing assessment/.test(l)));
});

test("a compliant two-round sequence passes", () => {
  const f = {
    body: "", labels: [],
    reviews: [findingsReview(1, "aaaaaaaaaa", "2026-01-01T01:00:00Z"), findingsReview(2, "bbbbbbbbbb", "2026-01-01T03:00:00Z")],
    reviewComments: [{ id: 11, pull_request_review_id: 1 }, { id: 21, pull_request_review_id: 2 }, { id: 22, pull_request_review_id: 2 }],
    comments: [
      assessment("Astra", 1, "aaaaaaaaaaaaaaaa", ["11"], "2026-01-01T01:10:00Z"),
      assessment("Fable", 1, "aaaaaaa", ["11"], "2026-01-01T01:12:00Z"),
      assessment("Fable", 2, "bbbbbbbbbb", ["21", "22"], "2026-01-01T03:05:00Z"),
      assessment("Astra", 2, "bbbbbbbbbbbb", ["21", "22"], "2026-01-01T03:06:00Z"),
    ],
    pushes: pushes("2026-01-01T00:00:00Z",
      ["2026-01-01T00:00:00Z", "aaaaaaa", "branch_creation"],
      ["2026-01-01T02:00:00Z", "bbbbbbb"],
      ["2026-01-01T04:00:00Z", "ccccccc"]),
  };
  const r = decide(f);
  assert.equal(r.state, "success", r.lines.join("\n"));
  assert.equal(r.description, "2 findings rounds assessed in order");
});

const oneRound = (comments, extra = {}) => ({
  body: "", labels: [],
  reviews: [findingsReview(1, "aaaaaaaaaa", "2026-01-01T01:00:00Z")],
  reviewComments: [{ id: 11, pull_request_review_id: 1 }, { id: 12, pull_request_review_id: 1 }],
  comments,
  pushes: pushes("2026-01-01T00:00:00Z", ["2026-01-01T00:00:00Z", "aaaaaaa", "branch_creation"]),
  ...extra,
});

test("a failed dispatch does not count", () => {
  const r = decide(oneRound([
    assessment("Astra", 1, "aaaaaaaaaa", ["11", "12"], "2026-01-01T01:10:00Z"),
    assessment("Fable", 1, null, [], "2026-01-01T01:11:00Z", { failed: true }),
  ]));
  assert.equal(r.state, "failure");
  assert.match(r.description, /Fable missing/);
});

test("an assessment of the wrong commit does not count", () => {
  const r = decide(oneRound([
    assessment("Astra", 1, "aaaaaaaaaa", ["11", "12"], "2026-01-01T01:10:00Z"),
    assessment("Fable", 1, "abbbbbbbbb", ["11", "12"], "2026-01-01T01:11:00Z"),
  ]));
  assert.equal(r.state, "failure");
  assert.match(r.description, /Fable missing/);
});

test("an assessment posted before the review does not count", () => {
  const r = decide(oneRound([
    assessment("Astra", 1, "aaaaaaaaaa", ["11", "12"], "2026-01-01T00:59:00Z"),
    assessment("Fable", 1, "aaaaaaaaaa", ["11", "12"], "2026-01-01T01:11:00Z"),
  ]));
  assert.equal(r.state, "failure");
  assert.match(r.description, /Astra missing/);
});

test("a partial assessment fails; a follow-up covering the rest passes", () => {
  const partial = [
    assessment("Astra", 1, "aaaaaaaaaa", ["11", "12"], "2026-01-01T01:10:00Z"),
    assessment("Fable", 1, "aaaaaaaaaa", ["11"], "2026-01-01T01:11:00Z"),
  ];
  assert.equal(decide(oneRound(partial)).state, "failure");
  const r = decide(oneRound([...partial, assessment("Fable", 1, "aaaaaaaaaa", ["12"], "2026-01-01T01:20:00Z", { followUp: 1 })]));
  assert.equal(r.state, "success", r.lines.join("\n"));
});

test("findings ids are read from the facts line only, not the body", () => {
  const a = parseAssessment(assessment("Astra", 1, "aaaaaaaaaa", ["11"], "2026-01-01T01:10:00Z"));
  assert.deepEqual(a.findings, ["11"]);
});

test("a Documentation pass counts the same way", () => {
  const doc = (who, at) => ({
    id: 5, created_at: at, user: OWNER,
    body: `## ${who} — round 1\n\n*Assessed at \`aaaaaaaaaa\` · findings \`11\`, \`12\` · documentation pass over \`0000000..aaaaaaaaaa\` · requested \`x\` at \`xhigh\`*\n\nOracle met at this head: yes`,
  });
  assert.equal(decide(oneRound([doc("Astra", "2026-01-01T01:10:00Z"), doc("Fable", "2026-01-01T01:12:00Z")])).state, "success");
});

test("each exemption line passes, and nothing else exempts", () => {
  for (const c of ["trivial", "sync", "registry", "prototype"]) {
    const r = decide(oneRound([], { body: `Summary\n\nReview class: ${c}\n`, pushes: undefined }));
    assert.equal(r.state, "success");
    assert.equal(r.description, `exempt: ${c}`);
  }
  assert.equal(exemptClass("Review class: documentation"), null);
  assert.equal(exemptClass("This is a trivial change. Review class trivial"), null);
  assert.equal(exemptClass("quoted: `Review class: trivial` inline"), null);
});

test("the waiver label without a reason fails; with a reason it passes", () => {
  const labelled = oneRound([], { labels: [WAIVER_LABEL] });
  const r1 = decide(labelled);
  assert.equal(r1.state, "failure");
  assert.ok(r1.lines[0].includes("does not apply"));
  const r2 = decide({ ...labelled, pushes: undefined, comments: [{ id: 1, created_at: "2026-01-01T02:00:00Z", user: OWNER, body: "Review gate waived: Astra sign-in down all day" }] });
  assert.equal(r2.state, "success");
  assert.equal(r2.description, "waived — Astra sign-in down all day");
  const r3 = decide({ ...labelled, comments: [{ id: 1, created_at: "2026-01-01T02:00:00Z", user: OWNER, body: "Review gate waived:   " }] });
  assert.equal(r3.state, "failure");
});

test("a waiver label without its reason never sets an exemption aside (KITT #294 round 2)", () => {
  for (const c of ["trivial", "sync", "registry", "prototype"]) {
    for (const comments of [[], [{ id: 1, created_at: "2026-01-01T02:00:00Z", user: OWNER, body: "Review gate waived:   " }]]) {
      const r = decide(oneRound(comments, { body: `Review class: ${c}`, labels: [WAIVER_LABEL], pushes: undefined }));
      assert.equal(r.state, "success", `${c}: ${JSON.stringify(r)}`);
      assert.equal(r.description, `exempt: ${c}`);
    }
  }
});

test("the waiver releases #915's out-of-order PR (approval item 2)", () => {
  const f = pr915();
  f.labels = [WAIVER_LABEL];
  f.comments.push({ id: 9, created_at: "2026-11-11T03:20:00Z", user: OWNER, body: "Review gate waived: round 1 fixes pushed before the assessments; both posted retroactively and concur." });
  assert.equal(decide({ ...f, pushes: undefined }).state, "success");
});

test("a later clean review does not discharge an earlier round", () => {
  const f = oneRound([]);
  f.reviews.push({ id: 2, user: CODEX, submitted_at: "2026-01-01T02:00:00Z", body: "Codex Review: Didn't find any major issues.\n\n**Reviewed commit:** `bbbbbbbbbb`" });
  assert.equal(decide(f).state, "failure");
});

test("no findings rounds passes without reading push history", () => {
  const f = oneRound([], { reviewComments: [], pushes: undefined });
  assert.deepEqual(decide(f).state, "success");
});

test("a findings round asks for push history before deciding", () => {
  const r = decide(oneRound([], { pushes: undefined }));
  assert.deepEqual(r, { need: "pushes", since: "2026-01-01T01:00:00Z" });
});

test("push history unavailable or incomplete is a note, never an error (amendment 1)", () => {
  const done = [assessment("Astra", 1, "aaaaaaaaaa", ["11", "12"], "2026-01-01T01:10:00Z"), assessment("Fable", 1, "aaaaaaaaaa", ["11", "12"], "2026-01-01T01:11:00Z")];
  const gone = decide(oneRound(done, { pushes: null }));
  assert.equal(gone.state, "success");
  assert.equal(gone.description, "1 findings round assessed; push order not checked");
  assert.ok(gone.lines.some((l) => /could not be read, so push order was not checked/.test(l)));
  const late = decide(oneRound(done, { pushes: pushes("2026-01-01T02:00:00Z", ["2026-01-01T02:00:00Z", "ccccccc"]) }));
  assert.equal(late.state, "success");
  assert.ok(late.lines.some((l) => /reaches back only to/.test(l)));
  // A missing assessment still fails, never errors, without push history.
  const missing = decide(oneRound(done.slice(0, 1), { pushes: null }));
  assert.equal(missing.state, "failure");
  assert.match(missing.description, /Fable missing/);
});

test("a branch deletion is not a push", () => {
  const done = [assessment("Astra", 1, "aaaaaaaaaa", ["11", "12"], "2026-01-01T01:10:00Z"), assessment("Fable", 1, "aaaaaaaaaa", ["11", "12"], "2026-01-01T01:11:00Z")];
  const f = oneRound(done);
  f.pushes.events.push({ type: "branch_deletion", at: "2026-01-01T01:05:00Z", after: "0000000" });
  assert.equal(decide(f).description, "1 findings round assessed in order");
  f.pushes.events.push({ type: "branch_creation", at: "2026-01-01T01:06:00Z", after: "ddddddd" });
  const r = decide(f);
  assert.equal(r.state, "success");
  assert.match(r.description, /1 push preceded its assessments/);
});

test("a pull request merged into the head branch counts as a push (Overhype.me PR #918)", () => {
  const done = [assessment("Astra", 1, "aaaaaaaaaa", ["11", "12"], "2026-01-01T01:10:00Z"), assessment("Fable", 1, "aaaaaaaaaa", ["11", "12"], "2026-01-01T01:11:00Z")];
  for (const type of ["pr_merge", "merge_queue_merge"]) {
    const f = oneRound(done);
    f.pushes.events.push({ type, at: "2026-01-01T01:05:00Z", after: "eeeeeee" });
    const r = decide(f);
    assert.equal(r.state, "success", type);
    assert.ok(r.lines.some((l) => /push `eeeeeee` .* preceded the Astra and Fable assessments/.test(l)), type);
  }
});

test("an unrecognised connector findings review fails loudly", () => {
  const f = oneRound([], { pushes: undefined });
  f.reviews = [{ id: 1, user: CODEX, submitted_at: "2026-01-01T01:00:00Z", body: "### Codex Review\n\nReviewed at abcdef1 (new format)" }];
  const r = decide(f);
  assert.equal(r.state, "failure");
  assert.match(r.description, /unrecognised findings review/);
});

// Overhype.me PR #1614 — Move Sentry's Report a Bug button to the bottom-left:
// the connector's findings review from 2026-12-05 carries no
// `**Reviewed commit:**` line, only GitHub's `commit_id`. Ids, times and the
// body's opening as read from GitHub (KITT #351).
const pr1614 = () => ({
  body: "## Summary\n...\n",
  labels: [],
  reviews: [
    {
      id: 6198950184, user: CODEX, state: "COMMENTED", submitted_at: "2026-12-05T00:31:08Z",
      commit_id: "2edabc6db425792ee1b6c918f9135088434426ca",
      body: "<!-- codex-code-review-finding:v1 -->\n\n\n### 💡 Codex Review\n\nhttps://github.com/TheAnswerManIsHere/Overhypeme/blob/2edabc6db425792ee1b6c918f9135088434426ca//workspace/Overhype-me/artifacts/overhype-me/e2e/feedbackWidgetPlacement.spec.ts#L52-L53\n**<sub><sub>![P2 Badge](https://img.shields.io/badge/P2-yellow?style=flat)</sub></sub>  Seed the visitor identity before testing button placement**\n",
    },
    { id: 6199132846, user: OWNER, state: "COMMENTED", submitted_at: "2026-12-05T00:52:39Z", commit_id: "363bc6ca40270ec54f7744dea1b0ba12e8b134c6", body: "" },
  ],
  reviewComments: [
    { id: 4807780359, pull_request_review_id: 6198950184 },
    { id: 4807931225, pull_request_review_id: 6199132846 },
  ],
  comments: [
    assessment("Astra", 1, "2edabc6db425792ee1b6c918f9135088434426ca", ["4807780359"], "2026-12-05T00:33:35Z"),
    assessment("Fable", 1, "2edabc6db425792ee1b6c918f9135088434426ca", ["4807780359"], "2026-12-05T00:33:36Z"),
  ],
  pushes: null,
});

test("PR #1614: a findings review with no reviewed-commit line takes GitHub's commit_id", () => {
  const { rounds, unrecognised } = findingsRounds(pr1614().reviews, pr1614().reviewComments);
  assert.deepEqual(unrecognised, []);
  assert.equal(rounds.length, 1);
  assert.equal(rounds[0].commit, "2edabc6db425792ee1b6c918f9135088434426ca");
  assert.deepEqual(rounds[0].findings, ["4807780359"]);
  const r = decide(pr1614());
  assert.equal(r.state, "success", r.description);
  assert.match(r.description, /1 findings round assessed/);
});

test("PR #1614 without its assessments still fails, naming the round", () => {
  const r = decide({ ...pr1614(), comments: [] });
  assert.equal(r.state, "failure");
  assert.match(r.description, /round at 2edabc6: Astra and Fable missing/);
});

test("the body line stays authoritative and must agree with commit_id", () => {
  const agree = pr915();
  agree.reviews[0].commit_id = "139cadbd65e521b8a8feb166715c75724cea4be6";
  const a = findingsRounds(agree.reviews, agree.reviewComments);
  assert.equal(a.rounds[0].commit, "139cadbd65");
  assert.deepEqual(a.unrecognised, []);

  const disagree = pr915();
  disagree.reviews[0].commit_id = "2edabc6db425792ee1b6c918f9135088434426ca";
  const d = findingsRounds(disagree.reviews, disagree.reviewComments);
  assert.deepEqual(d.rounds, []);
  assert.equal(d.unrecognised.length, 1);
  assert.match(d.unrecognised[0].reason, /disagrees/);
  const r = decide({ ...disagree, pushes: null });
  assert.equal(r.state, "failure");
  assert.match(r.description, /unrecognised findings review 5852633202/);
  assert.ok(r.lines.some((l) => /139cadbd65/.test(l) && /2edabc6/.test(l)), r.lines.join("\n"));
});

test("a findings review with neither a body line nor a usable commit_id fails loudly", () => {
  for (const commit_id of [undefined, null, "", "not-a-sha"]) {
    const f = pr1614();
    f.reviews[0].commit_id = commit_id;
    const r = decide(f);
    assert.equal(r.state, "failure", String(commit_id));
    assert.match(r.description, /unrecognised findings review 6198950184/);
  }
});

test("a human review with comments is not a round", () => {
  const f = oneRound([], { pushes: undefined });
  f.reviews[0].user = OWNER;
  assert.equal(decide(f).state, "success");
});

test("helpers", () => {
  assert.ok(sameCommit("139cadbd65", "139cadbd65e521b8a8feb166715c75724cea4be6"));
  assert.ok(!sameCommit("139cad", "139cadbd65"));
  assert.ok(!sameCommit("139cadbd66", "139cadbd65e5"));
  assert.equal(findingsRounds(pr915().reviews, pr915().reviewComments).rounds.length, 1);
  assert.equal(prNumber("issue_comment", { issue: { number: 5 } }), null);
  assert.equal(prNumber("issue_comment", { issue: { number: 5, pull_request: {} } }), 5);
  assert.equal(prNumber("pull_request_review", { pull_request: { number: 7 } }), 7);
  assert.equal(prNumber("workflow_dispatch", { inputs: { pr: "12" } }), 12);
  assert.equal(prNumber("workflow_dispatch", { inputs: { pr: "x" } }), null);
  assert.ok(decide({ ...pr915(), pushes: undefined }).need);
  const long = decide({ ...oneRound([], { labels: [WAIVER_LABEL] }), pushes: undefined, comments: [{ id: 1, created_at: "2026-01-02T00:00:00Z", user: OWNER, body: `Review gate waived: ${"x".repeat(200)}` }] });
  assert.ok(long.description.length <= 140);
});

// ── I/O ─────────────────────────────────────────────────────────────────────

/**
 * A stub GitHub: routes by path, records every status posted, and can fail
 * a named route. `heads` is consumed in order by successive PR reads, so a
 * head that moves mid-evaluation can be simulated.
 */
function stubGitHub({ facts, heads = ["h1", "h1"], fail = null, pageSize = 0 }) {
  const posted = [];
  let pulls = 0;
  const json = (body, link) => ({ ok: true, status: 200, json: async () => body, headers: { get: (h) => (h === "link" ? link ?? null : null) } });
  const paged = (arr, url) => {
    if (!pageSize) return json(arr);
    const u = new URL(url);
    const page = Number(u.searchParams.get("page") ?? "1");
    const slice = arr.slice((page - 1) * pageSize, page * pageSize);
    u.searchParams.set("page", String(page + 1));
    return json(slice, page * pageSize < arr.length ? `<${u}>; rel="next"` : null);
  };
  const fetchImpl = async (url, { method, body }) => {
    const path = url.replace("https://api.github.com/", "");
    if (fail && fail.test(`${method} ${path}`)) return { ok: false, status: 502, json: async () => ({}), headers: { get: () => null } };
    if (method === "POST") {
      posted.push(JSON.parse(body));
      return json({});
    }
    if (/^repos\/o\/r\/pulls\/1$/.test(path)) {
      const sha = heads[Math.min(pulls++, heads.length - 1)];
      return json({ body: facts.body, labels: facts.labels.map((name) => ({ name })), head: { sha, ref: "feature", repo: { full_name: "o/r" } } });
    }
    if (path.startsWith("repos/o/r/issues/1/comments")) return paged(facts.comments, url);
    if (path.startsWith("repos/o/r/pulls/1/reviews")) return paged(facts.reviews, url);
    if (path.startsWith("repos/o/r/pulls/1/comments")) return paged(facts.reviewComments, url);
    if (path.startsWith("repos/o/r/activity")) {
      if (facts.pushes === null) return json([]);
      return paged(facts.pushes.events.map((e) => ({ activity_type: e.type, timestamp: e.at, before: e.before, after: e.after })), url);
    }
    throw new Error(`unrouted ${method} ${path}`);
  };
  return { gh: client({ token: "t", fetchImpl }), posted };
}

const satisfied = () => oneRound([
  assessment("Astra", 1, "aaaaaaaaaa", ["11", "12"], "2026-01-01T01:10:00Z"),
  assessment("Fable", 1, "aaaaaaaaaa", ["11", "12"], "2026-01-01T01:11:00Z"),
]);

test("I/O: pending first, then the result, on the head", async () => {
  const { gh, posted } = stubGitHub({ facts: satisfied() });
  const r = await evaluate({ gh, repo: "o/r", pr: 1 });
  assert.deepEqual(posted.map((p) => p.state), ["pending", "success"]);
  assert.ok(posted.every((p) => p.context === CONTEXT));
  assert.equal(r.head, "h1");
});

test("I/O: pagination is followed to the end", async () => {
  const f = satisfied();
  // Push the satisfying assessments past the first page.
  f.comments = [...Array.from({ length: 5 }, (_, i) => ({ id: 100 + i, created_at: "2026-01-01T00:30:00Z", body: "chatter" })), ...f.comments];
  const { gh, posted } = stubGitHub({ facts: f, pageSize: 2 });
  await evaluate({ gh, repo: "o/r", pr: 1 });
  assert.equal(posted.at(-1).state, "success");
});

test("I/O: head moved during evaluation posts nothing after pending", async () => {
  const { gh, posted } = stubGitHub({ facts: satisfied(), heads: ["h1", "h2"] });
  const r = await evaluate({ gh, repo: "o/r", pr: 1 });
  assert.equal(r.posted, null);
  assert.deepEqual(posted.map((p) => p.state), ["pending"]);
});

test("I/O: a read failing after pending posts error, withdrawing an earlier success", async () => {
  const { gh, posted } = stubGitHub({ facts: satisfied(), fail: /^GET repos\/o\/r\/pulls\/1\/reviews/ });
  await evaluate({ gh, repo: "o/r", pr: 1 });
  assert.deepEqual(posted.map((p) => p.state), ["pending", "error"]);
});

test("I/O: a failure before pending posts nothing and throws (the previous status stands)", async () => {
  const { gh, posted } = stubGitHub({ facts: satisfied(), fail: /^POST / });
  await assert.rejects(evaluate({ gh, repo: "o/r", pr: 1 }));
  assert.deepEqual(posted, []);
});

test("I/O: transitions from success on an unchanged head", async () => {
  // An assessment deleted.
  const del = satisfied();
  del.comments = del.comments.slice(0, 1);
  let s = stubGitHub({ facts: del });
  await evaluate({ gh: s.gh, repo: "o/r", pr: 1 });
  assert.equal(s.posted.at(-1).state, "failure");
  // The exemption line removed: the rounds are evaluated again.
  const exempt = oneRound([], { body: "Review class: trivial" });
  s = stubGitHub({ facts: exempt });
  await evaluate({ gh: s.gh, repo: "o/r", pr: 1 });
  assert.equal(s.posted.at(-1).state, "success");
  s = stubGitHub({ facts: { ...exempt, body: "" } });
  await evaluate({ gh: s.gh, repo: "o/r", pr: 1 });
  assert.equal(s.posted.at(-1).state, "failure");
  // The waiver label removed.
  const waived = oneRound([{ id: 1, created_at: "2026-01-01T02:00:00Z", user: OWNER, body: "Review gate waived: outage" }], { labels: [WAIVER_LABEL] });
  s = stubGitHub({ facts: waived });
  await evaluate({ gh: s.gh, repo: "o/r", pr: 1 });
  assert.equal(s.posted.at(-1).state, "success");
  s = stubGitHub({ facts: { ...waived, labels: [] } });
  await evaluate({ gh: s.gh, repo: "o/r", pr: 1 });
  assert.equal(s.posted.at(-1).state, "failure");
});

test("I/O: push history unavailable is a note on success (amendment 1); a waived or exempt PR passes without it", async () => {
  let s = stubGitHub({ facts: satisfied(), fail: /^GET repos\/o\/r\/activity/ });
  await evaluate({ gh: s.gh, repo: "o/r", pr: 1 });
  assert.equal(s.posted.at(-1).state, "success");
  assert.match(s.posted.at(-1).description, /push order not checked/);
  s = stubGitHub({ facts: { ...satisfied(), pushes: null } });
  await evaluate({ gh: s.gh, repo: "o/r", pr: 1 });
  assert.equal(s.posted.at(-1).state, "success");
  s = stubGitHub({ facts: { ...satisfied(), body: "Review class: sync" }, fail: /^GET repos\/o\/r\/activity/ });
  await evaluate({ gh: s.gh, repo: "o/r", pr: 1 });
  assert.equal(s.posted.at(-1).state, "success");
});

// ── who is trusted ──────────────────────────────────────────────────────────

const by = (login, comments) => comments.map((c) => ({ ...c, user: { login } }));
const OUTSIDERS = ["o", "OverhypeMe", "someone-else"]; // the organization, another member, a stranger

test("an assessment counts from the trusted login only, whatever its case", () => {
  for (const login of OUTSIDERS) {
    const f = satisfied();
    const r = decide({ ...f, comments: by(login, f.comments) });
    assert.equal(r.state, "failure", login);
    assert.ok(r.lines.some((l) => /2 comments shaped like an assessment or a waiver, not posted by `TheAnswerManIsHere`: ignored/.test(l)), login);
  }
  assert.equal(decide({ ...satisfied(), trusted: "theanswermanishere" }).state, "success");
});

test("a waiver's reason counts from the trusted login only", () => {
  const reason = [{ id: 1, created_at: "2026-01-01T02:00:00Z", body: "Review gate waived: outage" }];
  const waived = (login) => decide(oneRound(by(login, reason), { labels: [WAIVER_LABEL] })).state;
  for (const login of OUTSIDERS) assert.equal(waived(login), "failure", login);
  assert.equal(waived(OWNER.login), "success");
});

test("with nobody to trust the gate refuses to decide", () => {
  assert.throws(() => decideAs(satisfied()), /trusted login is not known/);
});

test("I/O: the trusted login is the configured one, and the owner where none is", async () => {
  const run = async (io, login) => {
    const f = satisfied();
    const { gh, posted } = stubGitHub({ facts: { ...f, comments: by(login, f.comments) } });
    await evaluate({ gh, repo: "o/r", pr: 1, io });
    return posted.at(-1).state;
  };
  const none = configured("no-login", {});
  const absent = configured("no-file", null);
  assert.equal(await run(ORG, OWNER.login), "success");
  assert.equal(await run(ORG, "o"), "failure", "the organization is not the person");
  for (const io of [none, absent]) {
    assert.equal(await run(io, "o"), "success", "a personal account trusts its owner");
    assert.equal(await run(io, OWNER.login), "failure");
  }
});

// ── wiring ──────────────────────────────────────────────────────────────────

test("KITT's root workflow and the payload's are identical", (t) => {
  const payload = join(here, "../../.github/workflows/review-gate.yml");
  const root = join(here, "../../../.github/workflows/review-gate.yml");
  // In a consumer this file sits under scripts/, not core/scripts/, and the
  // synced copy IS the root copy: there is nothing to compare.
  if (basename(join(here, "../..")) !== "core" || !existsSync(payload)) return t.skip("not in KITT");
  assert.equal(readFileSync(root, "utf8"), readFileSync(payload, "utf8"));
});

test("no workflow job carries the status's name", () => {
  // A job check named like the commit status would be required too, and only
  // some events refresh it (KITT #294 round 1). Read whichever copy exists.
  const candidates = [join(here, "../../.github/workflows/review-gate.yml"), join(here, "../../../.github/workflows/review-gate.yml")];
  const file = candidates.find((p) => existsSync(p) && /review-gate\.mjs/.test(readFileSync(p, "utf8")));
  assert.ok(file, "the review-gate workflow is present");
  const names = [...readFileSync(file, "utf8").matchAll(/^\s{4}name:\s*(.+)$/gm)].map((m) => m[1].trim());
  assert.ok(names.length > 0, "found the job names");
  assert.ok(!names.includes(CONTEXT), `a job is named ${CONTEXT}`);
});

test("every setup-node step in the gate turns package-manager caching off", () => {
  // setup-node v5 enables caching from a consumer's `packageManager` field, and
  // the gate installs nothing, so a consumer pinning pnpm failed the step with
  // "Unable to locate executable file: pnpm" before the gate ran (Overhype.me,
  // after its #1407). Read whichever copy exists, as the test above does.
  const candidates = [join(here, "../../.github/workflows/review-gate.yml"), join(here, "../../../.github/workflows/review-gate.yml")];
  const file = candidates.find((p) => existsSync(p) && /review-gate\.mjs/.test(readFileSync(p, "utf8")));
  assert.ok(file, "the review-gate workflow is present");
  const steps = readFileSync(file, "utf8").split(/\n(?=\s*- (?:uses|name|run):)/).filter((s) => /uses:\s*actions\/setup-node@/.test(s));
  assert.ok(steps.length > 0, "found the setup-node step");
  for (const s of steps) assert.match(s, /^\s*package-manager-cache:\s*false\s*$/m, "setup-node must not cache: the gate installs nothing");
});

// ── The Shell: locked acceptance tests (KITT #370, PLAN_LOCKED_ACCEPTANCE.md) ─
//
// A synthetic enabled repository: an overlay declaration on the base, one
// feature ("share") with a plan, a manifest, two spec files and a helper, and
// a Playwright results artifact built per case. Each case states the plan's
// Testing Plan line it covers.

const sha256 = (s) => createHash("sha256").update(s).digest("hex");
const HEAD = "a".repeat(40);
const OVERLAY_MD = [
  "# Overlay declarations", "", "## Acceptance lock", "",
  "- Acceptance lock: enabled",
  "- Product paths: `app/**`, `e2e/**`",
  "- Acceptance fixture: `e2e/acceptance/fixture.ts`",
  "- Evidence workflow: `Build`",
  "- Evidence artifact: `acceptance-results`",
  "", "## Something else", "",
].join("\n");
const OVERLAY = parseOverlay(OVERLAY_MD);
const PLAN_PATH = "docs/plans/PLAN_SHARE.md";
const planMd = (extra = "") => [
  "# Plan — share", "", "Acceptance lock: required", "",
  "## Product Intent",
  "- PI-1 [increment 1]: a visitor can share a fact.",
  "- PI-2 [increment 2]: the shared card shows the fact's text.",
  extra,
  "", "## Must Not Change",
  "- MNC-1 [increment 1]: signed-out visitors still see facts.",
  "", "## Testing Plan", "- PI-1 is driven from the fact page.", "",
].join("\n");
const SPEC1 = "e2e/acceptance/share.spec.ts";
const SPEC2 = "e2e/acceptance/share-card.spec.ts";
const HELPER = "e2e/acceptance/helpers/share.ts";
const FIXTURE = "e2e/acceptance/fixture.ts";
const MANIFEST = ".agents/acceptance/share.json";
const T = {
  "PI-1": { file: SPEC1, title: "PI-1 a visitor shares a fact" },
  "PI-2": { file: SPEC2, title: "PI-2 the card shows the text" },
  "MNC-1": { file: SPEC1, title: "MNC-1 signed-out visitors see facts" },
};
const manifestOf = ({ builtThrough = 0, states = {}, digests = [sha256(planMd())], increments = {}, extraItems = {}, tests = {}, helpers = [HELPER], plan = PLAN_PATH, priv = null } = {}) => {
  const m = { feature: "share", ...(priv ? { private: priv } : { plan }), digests, builtThrough, helpers, items: {} };
  for (const id of ["PI-1", "PI-2", "MNC-1"]) {
    m.items[id] = { increment: increments[id] ?? (id === "PI-2" ? 2 : 1), state: states[id] ?? (id === "MNC-1" ? "required" : "pending"), tests: tests[id] ?? [T[id]] };
  }
  Object.assign(m.items, extraItems);
  return JSON.stringify(m, null, 2);
};
const baseFiles = (over = {}) => ({
  "docs/ai-context/overlay-declarations.md": OVERLAY_MD,
  [PLAN_PATH]: planMd(),
  [MANIFEST]: manifestOf(),
  [SPEC1]: "test('PI-1 a visitor shares a fact', ...); test('MNC-1 signed-out visitors see facts', ...);",
  [SPEC2]: "test('PI-2 the card shows the text', ...);",
  [HELPER]: "export const share = async (page) => { await expect(page.getByRole('button')).toBeVisible(); };",
  [FIXTURE]: "export const test = base.extend({ /* obligation-step rule */ });",
  "app/share.ts": "export {};",
  ...over,
});
// The PR's result: the base with the PR's own files laid over it (null deletes).
const prFiles = (base, changes) => {
  const out = { ...base };
  for (const [p, c] of Object.entries(changes)) {
    if (c === null) delete out[p];
    else out[p] = c;
  }
  return out;
};

// One Playwright JSON report. Each row: [testRef, outcome, item?]. Outcomes:
// pass, pending (fails inside its obligation step), pass-unexpected,
// fail-outside, error-inside (a second error beside the step's), skipped,
// interrupted. Every test carries the lock annotation `hash` unless null.
const pwTest = ({ file, title }, outcome, item, hash) => {
  const ann = hash === null ? [] : [{ type: "acceptance-lock", description: hash }];
  const obligation = (error) => ({ title: `${item} obligation`, duration: 1, ...(error ? { error: { message: error } } : {}), steps: [] });
  const r = {
    pass: { expectedStatus: "passed", status: "expected", result: { status: "passed", errors: [], steps: [obligation(null)] } },
    pending: { expectedStatus: "failed", status: "expected", result: { status: "failed", errors: [{ message: "expect(locator).toBeVisible() failed" }], steps: [{ title: "log in", duration: 1, steps: [] }, obligation("expect(locator).toBeVisible() failed")] } },
    "pass-unexpected": { expectedStatus: "failed", status: "unexpected", result: { status: "passed", errors: [], steps: [obligation(null)] } },
    "fail-outside": { expectedStatus: "failed", status: "expected", result: { status: "failed", errors: [{ message: "login timed out" }], steps: [{ title: "log in", duration: 1, error: { message: "login timed out" }, steps: [] }] } },
    "error-inside": { expectedStatus: "failed", status: "expected", result: { status: "failed", errors: [{ message: "expect(locator).toBeVisible() failed" }, { message: "TypeError: cannot read properties of undefined" }], steps: [obligation("expect(locator).toBeVisible() failed")] } },
    "required-fails": { expectedStatus: "passed", status: "unexpected", result: { status: "failed", errors: [{ message: "expect(locator).toBeVisible() failed" }], steps: [obligation("expect(locator).toBeVisible() failed")] } },
    skipped: { expectedStatus: "skipped", status: "skipped", result: { status: "skipped", errors: [], steps: [] } },
    interrupted: { expectedStatus: "passed", status: "unexpected", result: { status: "interrupted", errors: [], steps: [] } },
  }[outcome];
  return { file: file.replace(/^e2e\//, ""), spec: { title, file: file.replace(/^e2e\//, ""), tests: [{ expectedStatus: r.expectedStatus, status: r.status, annotations: ann, results: [r.result] }] } };
};
const report = (rows, hash) => {
  const byFile = new Map();
  for (const [ref, outcome, item = ref.title.split(" ")[0]] of rows) {
    const t = pwTest(ref, outcome, item, hash);
    if (!byFile.has(t.file)) byFile.set(t.file, []);
    byFile.get(t.file).push(t.spec);
  }
  return { config: { rootDir: "/home/runner/work/r/r/e2e" }, suites: [...byFile].map(([file, specs]) => ({ title: file, file, specs, suites: [] })) };
};
const CANARY = { file: "e2e/acceptance/canary.spec.ts", title: "canary" };
// Evidence for a result tree: rows given, else every item in its manifest state.
const evidenceFor = (files, rows, { hash, conclusion = "success", reports } = {}) => {
  const h = hash === undefined ? lockHash(treeOf(files), OVERLAY) : hash;
  if (!rows) {
    rows = [[CANARY, "pass", "canary"]];
    for (const p of Object.keys(files).filter((p) => p.startsWith(".agents/acceptance/"))) {
      const m = JSON.parse(files[p]);
      for (const [id, it] of Object.entries(m.items)) for (const t of it.tests) rows.push([t, it.state === "required" ? "pass" : "pending", id]);
    }
  }
  return { status: "completed", conclusion, runId: 77, attempt: 1, reports: reports ?? [report(rows, h)] };
};
const ORACLE = (digest = sha256(planMd()), file = "PLAN_SHARE.md") => `Oracle source: ${file}, sha256 ${digest}, approved by David 2026-12-19`;
const amendment = (who, { head = HEAD, diff, verdict = "agree", login = "TheAnswerManIsHere", at = "2026-01-02T00:00:00Z", failed = false } = {}) => ({
  id: Math.floor(Math.random() * 1e9), created_at: at, user: { login },
  body: failed
    ? `## ${who} — acceptance amendment: **dispatch failed**\n\nNo assessment: timeout.`
    : `## ${who} — acceptance amendment\n\nAssessed at ${head}, locked diff ${diff}\n\nThe change removes a duplicated wait.\n\nVerdict: ${verdict}\n`,
});
// The facts the gate reads for one PR: base and result trees, the changed
// paths, the evidence, the owner, the head. `body`, `comments`, `labels` are
// the review gate's own.
const accFacts = ({ base = baseFiles(), changes = {}, body = "", comments = [], labels = [], evidence, headSha = HEAD } = {}) => {
  const result = prFiles(base, changes);
  return {
    body, labels, comments, reviews: [], reviewComments: [],
    acceptance: {
      overlay: OVERLAY, owner: "TheAnswerManIsHere", head: headSha,
      base: treeOf(base), result: treeOf(result), changed: Object.keys(changes),
      evidence: evidence === undefined ? evidenceFor(result) : evidence,
    },
  };
};
const fails = (r, re) => {
  assert.equal(r.state, "failure", `${r.description}\n${(r.lines ?? []).join("\n")}`);
  if (re) assert.match([r.description, ...r.lines].join("\n"), re);
};
const passes = (r) => assert.equal(r.state, "success", `${r.description}\n${(r.lines ?? []).join("\n")}`);
// Increment 1 delivered: PI-1 promoted, builtThrough 1, the behaviour in app/.
const increment1 = (over = {}) => ({
  "app/share.ts": "export const share = () => true;",
  [MANIFEST]: manifestOf({ builtThrough: 1, states: { "PI-1": "required" } }),
  ...over,
});
const deliveryBody = (k = 1, extra = "") => `## Summary\n\n${ORACLE()}\nAcceptance: share increment ${k}\n${extra}`;

// ── delivery ─────────────────────────────────────────────────────────────────

test("delivery: a correct increment passes, and the success names the base lock", () => {
  const r = decide(accFacts({ body: deliveryBody(1), changes: increment1() }));
  passes(r);
  assert.match(r.description, /lock [0-9a-f]{7}/);
  assert.equal(r.baseLock, lockHash(treeOf(baseFiles()), OVERLAY));
});

test("delivery: an omitted behaviour without promotion fails", () => {
  const r = decide(accFacts({ body: deliveryBody(1), changes: { "app/share.ts": "export const share = () => true;" } }));
  fails(r, /PI-1 \(increment 1\) is still pending|builtThrough/);
});

test("delivery: a promotion without the behaviour fails (the promoted test does not pass)", () => {
  const changes = increment1({ "app/share.ts": "export {}; // not built" });
  const result = prFiles(baseFiles(), changes);
  const rows = [[CANARY, "pass", "canary"], [T["PI-1"], "required-fails"], [T["PI-2"], "pending"], [T["MNC-1"], "pass"]];
  fails(decide(accFacts({ body: deliveryBody(1), changes, evidence: evidenceFor(result, rows) })), /PI-1 a visitor shares a fact.*(did not pass|failed)/);
});

test("delivery: a skipped increment fails", () => {
  const changes = { "app/share.ts": "x", [MANIFEST]: manifestOf({ builtThrough: 2, states: { "PI-1": "required", "PI-2": "required" } }) };
  fails(decide(accFacts({ body: deliveryBody(2), changes })), /increment 2.*expected increment 1|builtThrough/);
});

test("delivery: a PR citing a locked plan without the Acceptance line fails", () => {
  fails(decide(accFacts({ body: `## Summary\n\n${ORACLE()}\n`, changes: increment1() })), /Acceptance: share increment/);
});

test("delivery: a product PR with no Oracle source line, or a mistyped plan file, fails", () => {
  fails(decide(accFacts({ body: "## Summary\n\nAcceptance: share increment 1\n", changes: increment1() })), /Oracle source/);
  fails(decide(accFacts({ body: `${ORACLE(undefined, "PLAN_SHAER.md")}\n`, changes: { "app/other.ts": "x" } })), /PLAN_SHAER\.md.*does not exist/);
});

test("delivery: a new-template plan without a manifest fails", () => {
  const base = baseFiles({ "docs/plans/PLAN_NEW.md": "# Plan — new\n\nAcceptance lock: required\n\n## Product Intent\n- PI-1 [increment 1]: x\n" });
  fails(decide(accFacts({ base, body: "Oracle source: PLAN_NEW.md, sha256 " + "b".repeat(64) + "\n", changes: { "app/new.ts": "x" } })), /Acceptance lock: required.*no (admitted )?manifest/);
});

test("delivery: a pre-activation plan and a bugfix tier both pass", () => {
  const base = baseFiles({ "docs/plans/PLAN_OLD.md": "# Plan — old\n\n## Product Intent\n- the old way\n" });
  passes(decide(accFacts({ base, body: "Oracle source: PLAN_OLD.md, sha256 " + "c".repeat(64) + "\n", changes: { "app/old.ts": "x" } })));
  passes(decide(accFacts({ body: "Oracle source: bugfix Tier A — regression test in app/old.test.ts\n", changes: { "app/old.ts": "x" } })));
  passes(decide(accFacts({ body: "Oracle source: no plan\n", changes: { "app/old.ts": "x" } })));
});

test("delivery: an unrelated PR and a later increment both pass", () => {
  // Unrelated: a docs-only PR touches no product path and needs no evidence.
  passes(decide(accFacts({ body: "", changes: { "docs/notes.md": "x" }, evidence: null })));
  // A later increment, after increment 1 merged.
  const after1 = prFiles(baseFiles(), increment1());
  const changes = { "app/card.ts": "x", [MANIFEST]: manifestOf({ builtThrough: 2, states: { "PI-1": "required", "PI-2": "required" } }) };
  passes(decide(accFacts({ base: after1, body: deliveryBody(2), changes })));
});

test("delivery: a plan digest the manifest has not admitted fails until a revised acceptance PR admits it", () => {
  const revised = planMd("- PI-3 [increment 2]: the card has a share count.");
  const base = baseFiles({ [PLAN_PATH]: revised });
  const body = `${ORACLE(sha256(revised))}\nAcceptance: share increment 1\n`;
  fails(decide(accFacts({ base, body, changes: increment1() })), /has not admitted/);
});

// ── locked changes ───────────────────────────────────────────────────────────

const lockedEdits = {
  "an edited assertion": { [SPEC1]: "test('PI-1 a visitor shares a fact', ...); // assertion loosened" },
  "a deleted spec": { [SPEC2]: null },
  "a mapping dropped": { [MANIFEST]: manifestOf({ tests: { "PI-2": [T["PI-1"]] } }) },
  "a weakened listed helper": { [HELPER]: "export const share = async () => {};" },
  "a changed acceptance fixture": { [FIXTURE]: "export const test = base;" },
  "required → pending": { [MANIFEST]: manifestOf({ states: { "MNC-1": "pending" } }) },
  "an increment moved later": { [MANIFEST]: manifestOf({ increments: { "PI-1": 2 } }) },
};

for (const [name, changes] of Object.entries(lockedEdits)) {
  test(`locked change: ${name} fails without an amendment`, () => {
    fails(decide(accFacts({ body: "Oracle source: no plan\n", changes })), /locked/i);
  });
  test(`locked change: ${name} fails on a Trivial-class PR and on a waived PR`, () => {
    fails(decide(accFacts({ body: "Review class: trivial\n", changes, evidence: null })), /locked/i);
    const waiver = { id: 1, created_at: "2026-01-02T00:00:00Z", user: OWNER, body: "Review gate waived: Astra down" };
    fails(decide(accFacts({ body: "Oracle source: no plan\n", labels: [WAIVER_LABEL], comments: [waiver], changes })), /locked/i);
  });
}

test("locked change: an authorised removal reconciles against the resulting manifest", () => {
  // PI-2's test is removed and its spec deleted; the mapping moves PI-2 onto a new spec.
  const NEW = { file: "e2e/acceptance/share-card-v2.spec.ts", title: "PI-2 the card shows the text (v2)" };
  const changes = { [SPEC2]: null, [NEW.file]: "test(...)", [MANIFEST]: manifestOf({ tests: { "PI-2": [NEW] } }) };
  const f = accFacts({ body: "Oracle source: no plan\n", changes });
  const diff = lockedDiffHash(lockedChanges(f.acceptance.base, f.acceptance.result, OVERLAY), f.acceptance.base, f.acceptance.result);
  f.comments = [amendment("Astra", { diff }), amendment("Fable", { diff })];
  passes(decide(f));
});

test("locked change: a strengthening move needs no agreement", () => {
  passes(decide(accFacts({ body: deliveryBody(1), changes: increment1() })));
  const c = lockedChanges(treeOf(baseFiles()), treeOf(prFiles(baseFiles(), increment1())), OVERLAY);
  assert.ok(c.length === 1 && c[0].strengthening, JSON.stringify(c));
});

// ── admission (the acceptance PR) ────────────────────────────────────────────

// Before the acceptance PR: the plan only, no manifest, specs or helper.
const preAcceptance = () => {
  const b = baseFiles();
  for (const p of [MANIFEST, SPEC1, SPEC2, HELPER]) delete b[p];
  delete b[PLAN_PATH];
  return b;
};
const acceptancePR = (over = {}) => ({
  [PLAN_PATH]: planMd(), [MANIFEST]: manifestOf(),
  [SPEC1]: baseFiles()[SPEC1], [SPEC2]: baseFiles()[SPEC2], [HELPER]: baseFiles()[HELPER],
  ...over,
});

test("admission: complete coverage passes", () => {
  passes(decide(accFacts({ base: preAcceptance(), body: `${ORACLE()}\n`, changes: acceptancePR() })));
});

test("admission: a missing id fails", () => {
  const m = JSON.parse(manifestOf());
  delete m.items["MNC-1"];
  fails(decide(accFacts({ base: preAcceptance(), body: `${ORACLE()}\n`, changes: acceptancePR({ [MANIFEST]: JSON.stringify(m) }) })), /MNC-1.*no test/);
});

test("admission: a missing spec fails", () => {
  const changes = acceptancePR();
  delete changes[SPEC2];
  fails(decide(accFacts({ base: preAcceptance(), body: `${ORACLE()}\n`, changes })), /share-card\.spec\.ts.*does not exist/);
});

test("admission: a wrong digest fails", () => {
  fails(decide(accFacts({ base: preAcceptance(), body: `${ORACLE("d".repeat(64))}\n`, changes: acceptancePR() })), /digest/);
});

test("admission: an increment other than the plan's fails", () => {
  fails(decide(accFacts({ base: preAcceptance(), body: `${ORACLE()}\n`, changes: acceptancePR({ [MANIFEST]: manifestOf({ increments: { "PI-2": 1 } }) }) })), /PI-2.*increment 1.*plan assigns increment 2/);
});

test("admission: the head's results must show each item in its declared state", () => {
  const changes = acceptancePR();
  const result = prFiles(preAcceptance(), changes);
  // PI-1 declared pending, but the behaviour already exists: it passes.
  const rows = [[CANARY, "pass", "canary"], [T["PI-1"], "pass-unexpected"], [T["PI-2"], "pending"], [T["MNC-1"], "pass"]];
  fails(decide(accFacts({ base: preAcceptance(), body: `${ORACLE()}\n`, changes, evidence: evidenceFor(result, rows) })), /PI-1.*passed/);
});

test("admission: the private path is checked for internal completeness only", () => {
  const digest = "e".repeat(64);
  const changes = acceptancePR({ [MANIFEST]: manifestOf({ priv: "PLAN_SECRET.md", digests: [digest] }) });
  delete changes[PLAN_PATH];
  const body = `Oracle source: PLAN_SECRET.md, sha256 ${digest}, private path\n`;
  const r = decide(accFacts({ base: preAcceptance(), body, changes }));
  passes(r);
  assert.ok(r.lines.some((l) => /private path/.test(l) && /internal completeness/.test(l)), r.lines.join("\n"));
  const m = JSON.parse(changes[MANIFEST]);
  m.items["PI-2"].tests = [];
  fails(decide(accFacts({ base: preAcceptance(), body, changes: { ...changes, [MANIFEST]: JSON.stringify(m) } })), /PI-2.*no test/);
});

// ── execution ────────────────────────────────────────────────────────────────

const execCase = (mutate, opts = {}) => {
  const changes = { "app/other.ts": "x" };
  const result = prFiles(baseFiles(), changes);
  const rows = [[CANARY, "pass", "canary"], [T["PI-1"], "pending"], [T["PI-2"], "pending"], [T["MNC-1"], "pass"]];
  return decide(accFacts({ body: "Oracle source: no plan\n", changes, evidence: evidenceFor(result, mutate(rows), opts) }));
};

test("execution: the baseline unrelated product PR passes", () => passes(execCase((r) => r)));

test("execution: missing, skipped and interrupted results fail", () => {
  fails(execCase((r) => r.filter(([t]) => t !== T["PI-2"])), /PI-2 the card shows the text.*missing/);
  fails(execCase((r) => r.map((x) => (x[0] === T["MNC-1"] ? [x[0], "skipped"] : x))), /MNC-1.*skipped/);
  fails(execCase((r) => r.map((x) => (x[0] === T["MNC-1"] ? [x[0], "interrupted"] : x))), /MNC-1.*interrupted/);
});

test("execution: a pending test failing outside its obligation step fails", () => {
  fails(execCase((r) => r.map((x) => (x[0] === T["PI-1"] ? [x[0], "fail-outside"] : x))), /PI-1.*outside its obligation step/);
});

test("execution: an unrelated error inside a pending test fails", () => {
  fails(execCase((r) => r.map((x) => (x[0] === T["PI-1"] ? [x[0], "error-inside"] : x))), /PI-1.*outside its obligation step|TypeError/);
});

test("execution: evidence from only one of the parallel and serial invocations fails", () => {
  const changes = { "app/other.ts": "x" };
  const result = prFiles(baseFiles(), changes);
  const h = lockHash(treeOf(result), OVERLAY);
  const parallel = report([[CANARY, "pass", "canary"], [T["PI-1"], "pending"], [T["MNC-1"], "pass"]], h);
  const serial = report([[T["PI-2"], "pending"]], h);
  passes(decide(accFacts({ body: "Oracle source: no plan\n", changes, evidence: evidenceFor(result, null, { reports: [parallel, serial] }) })));
  fails(decide(accFacts({ body: "Oracle source: no plan\n", changes, evidence: evidenceFor(result, null, { reports: [parallel] }) })), /PI-2.*missing/);
});

test("execution: a workflow-only change is reconciled where Execution paths are declared (Codex 4985392762)", () => {
  const withExec = parseOverlay(OVERLAY_MD.replace("- Evidence artifact: `acceptance-results`", "- Evidence artifact: `acceptance-results`\n- Execution paths: `.github/workflows/**`, `scripts/lanes.json`"));
  assert.deepEqual(withExec.executionPaths, [".github/workflows/**", "scripts/lanes.json"]);
  assert.deepEqual(withExec.problems, [], "the field is optional");
  const changes = { ".github/workflows/build.yml": "lanes changed" };
  const result = prFiles(baseFiles(), changes);
  // The artifact drops PI-2's locked test.
  const dropped = evidenceFor(result, [[CANARY, "pass", "canary"], [T["PI-1"], "pending"], [T["MNC-1"], "pass"]]);
  const run = (overlay, evidence, body = "") => {
    const f = accFacts({ body, changes, evidence });
    f.acceptance.overlay = overlay;
    return decide(f);
  };
  // Without the field: exactly as before, no evidence owed.
  passes(run(OVERLAY, dropped));
  passes(run(OVERLAY, null));
  // With it: the missing locked test fails; complete evidence passes with no Oracle source or Acceptance line.
  fails(run(withExec, dropped), /PI-2.*missing/);
  passes(run(withExec, evidenceFor(result)));
  // An exempt class is not reconciled.
  passes(run(withExec, dropped, "Review class: trivial\n"));
});

test("execution: a manifest-only change needs evidence too", () => {
  const changes = increment1();
  delete changes["app/share.ts"];
  const f = accFacts({ body: deliveryBody(1), changes, evidence: { status: "completed", conclusion: "success", runId: 1, attempt: 1, reports: [] } });
  fails(decide(f), /no acceptance results/);
});

test("execution: before Build completes the gate is pending; after completion it decides", () => {
  const r = decide(accFacts({ body: "Oracle source: no plan\n", changes: { "app/other.ts": "x" }, evidence: { status: "pending" } }));
  assert.equal(r.state, "pending");
  assert.match(r.description, /waiting for acceptance evidence/);
  passes(execCase((x) => x));
});

test("execution: a failed run's evidence is refused, and a recovered rerun is read", () => {
  fails(execCase((x) => x, { conclusion: "failure" }), /concluded failure/);
  passes(execCase((x) => x, { conclusion: "success" }));
});

test("execution: a waiting check never covers a failure elsewhere", () => {
  // Pending evidence plus a locked change without amendment is a failure, not pending.
  const r = decide(accFacts({ body: "Oracle source: no plan\n", changes: lockedEdits["an edited assertion"], evidence: { status: "pending" } }));
  fails(r, /locked/);
});

// ── amendments ───────────────────────────────────────────────────────────────

const amended = (comments) => {
  const f = accFacts({ body: "Oracle source: no plan\n", changes: lockedEdits["an edited assertion"] });
  const diff = lockedDiffHash(lockedChanges(f.acceptance.base, f.acceptance.result, OVERLAY), f.acceptance.base, f.acceptance.result);
  f.comments = comments(diff);
  return f;
};

test("amendment: two valid agreements pass", () => {
  passes(decide(amended((diff) => [amendment("Astra", { diff }), amendment("Fable", { diff })])));
});

test("amendment: an outsider, a stale hash, an agreement then a refusal, one missing, and a failed dispatch each fail", () => {
  fails(decide(amended((diff) => [amendment("Astra", { diff }), amendment("Fable", { diff, login: "someone-else" })])), /Fable/);
  fails(decide(amended((diff) => [amendment("Astra", { diff }), amendment("Fable", { diff: "0".repeat(64) })])), /Fable.*locked diff/);
  fails(decide(amended((diff) => [amendment("Astra", { diff, head: "b".repeat(40) }), amendment("Fable", { diff })])), /Astra.*head/);
  fails(decide(amended((diff) => [
    amendment("Astra", { diff }), amendment("Fable", { diff }),
    amendment("Fable", { diff, verdict: "disagree", at: "2026-01-03T00:00:00Z" }),
  ])), /Fable.*disagree/);
  fails(decide(amended((diff) => [amendment("Astra", { diff })])), /Fable.*missing/);
  fails(decide(amended((diff) => [amendment("Astra", { diff }), amendment("Fable", { failed: true })])), /Fable.*dispatch failed/);
});

test("amendment: a qualified verdict field is not an agreement (Codex 4985392758)", () => {
  for (const verdict of ["agree only after the assertion is restored", "agreed", "agree, with conditions"]) {
    fails(decide(amended((diff) => [amendment("Astra", { diff }), amendment("Fable", { diff, verdict })])), /Fable: verdict/);
  }
  // The first Verdict line is the header's; a later "Verdict: agree" in the prose cannot stand in for it.
  const f = amended((diff) => [amendment("Astra", { diff }), amendment("Fable", { diff, verdict: "refuse" })]);
  f.comments[1].body += "\nAn agreement would read:\nVerdict: agree\n";
  fails(decide(f), /Fable: verdict refuse/);
});

test("amendment: Trivial-class and waived PRs editing a locked file still need both agreements", () => {
  for (const extra of [{ body: "Review class: trivial\n" }, { labels: [WAIVER_LABEL] }]) {
    const f = amended(() => [{ id: 1, created_at: "2026-01-02T00:00:00Z", user: OWNER, body: "Review gate waived: Astra down" }]);
    Object.assign(f, extra);
    fails(decide(f), /locked/);
  }
});

// ── baseline: evidence must have run the current lock ───────────────────────

test("baseline: evidence tested against an old locked set is refused, and recovers after a base merge", () => {
  // Main moved on: increment 1 merged, so the lock changed under this open PR.
  const main1 = prFiles(baseFiles(), increment1());
  const changes = { "app/other.ts": "x" };
  const oldResult = prFiles(baseFiles(), changes);
  const stale = evidenceFor(oldResult, [[CANARY, "pass", "canary"], [T["PI-1"], "pending"], [T["PI-2"], "pending"], [T["MNC-1"], "pass"]]);
  fails(decide(accFacts({ base: main1, body: "Oracle source: no plan\n", changes, evidence: stale })), /tested lock [0-9a-f]{7}.*merge/);
  // A re-evaluation, or a rerun of the old Build (same merge revision), carries the same hash: still refused.
  fails(decide(accFacts({ base: main1, body: "Oracle source: no plan\n", changes, evidence: { ...stale, attempt: 2 } })), /tested lock/);
  // After merging main in, a fresh Build tests the current lock.
  passes(decide(accFacts({ base: main1, body: "Oracle source: no plan\n", changes })));
});

test("baseline: a base change outside the locked set needs no new Build", () => {
  const moved = baseFiles({ "app/unrelated.ts": "changed on main", "README.md": "x" });
  const changes = { "app/other.ts": "x" };
  const evidence = evidenceFor(prFiles(baseFiles(), changes));
  passes(decide(accFacts({ base: moved, body: "Oracle source: no plan\n", changes, evidence })));
});

test("baseline: a promoting increment changes the lock hash, and so does a spec-only amendment", () => {
  const h0 = lockHash(treeOf(baseFiles()), OVERLAY);
  assert.notEqual(lockHash(treeOf(prFiles(baseFiles(), increment1())), OVERLAY), h0);
  assert.notEqual(lockHash(treeOf(prFiles(baseFiles(), lockedEdits["an edited assertion"])), OVERLAY), h0);
  assert.equal(lockHash(treeOf(prFiles(baseFiles(), { "app/x.ts": "y" })), OVERLAY), h0);
});

// ── a revised plan ───────────────────────────────────────────────────────────

const REVISED = planMd("- PI-3 [increment 2]: the card has a share count.");
const PI3 = { file: "e2e/acceptance/share-count.spec.ts", title: "PI-3 the card has a share count" };

test("plan revision: a same-filename revision adding a requirement leaves the old manifest insufficient", () => {
  const changes = { [PLAN_PATH]: REVISED, "app/share.ts": "x", [MANIFEST]: manifestOf({ builtThrough: 1, states: { "PI-1": "required" } }) };
  fails(decide(accFacts({ body: `${ORACLE(sha256(REVISED))}\nAcceptance: share increment 1\n`, changes })), /has not admitted/);
});

test("revised acceptance PR: a new digest and its obligations, without advancing builtThrough, then implementation uses it", () => {
  const manifest = manifestOf({ digests: [sha256(planMd()), sha256(REVISED)], extraItems: { "PI-3": { increment: 2, state: "pending", tests: [PI3] } } });
  const changes = { [PLAN_PATH]: REVISED, [MANIFEST]: manifest, [PI3.file]: "test('PI-3 ...')" };
  passes(decide(accFacts({ body: `${ORACLE(sha256(REVISED))}\n`, changes })));
  // Missing PI-3's mapping: the revision is incomplete.
  const short = { ...changes, [MANIFEST]: manifestOf({ digests: [sha256(planMd()), sha256(REVISED)] }) };
  fails(decide(accFacts({ body: `${ORACLE(sha256(REVISED))}\n`, changes: short })), /PI-3.*no test/);
  // Advancing builtThrough in the same PR is refused.
  const advancing = { ...changes, "app/share.ts": "y", [MANIFEST]: manifestOf({ builtThrough: 1, states: { "PI-1": "required" }, digests: [sha256(planMd()), sha256(REVISED)], extraItems: { "PI-3": { increment: 2, state: "pending", tests: [PI3] } } }) };
  fails(decide(accFacts({ body: `${ORACLE(sha256(REVISED))}\nAcceptance: share increment 1\n`, changes: advancing })), /revised acceptance PR.*builtThrough/);
  // Then increment 1 cites the new digest and passes.
  const after = prFiles(baseFiles(), changes);
  const inc = { "app/share.ts": "y", [MANIFEST]: manifestOf({ builtThrough: 1, states: { "PI-1": "required" }, digests: [sha256(planMd()), sha256(REVISED)], extraItems: { "PI-3": { increment: 2, state: "pending", tests: [PI3] } } }) };
  passes(decide(accFacts({ base: after, body: `${ORACLE(sha256(REVISED))}\nAcceptance: share increment 1\n`, changes: inc })));
});

test("an enabled repository with no acceptance facts read is untouched by the lock", () => {
  // Disabled overlay: the gate's old decision stands alone.
  assert.equal(parseOverlay("# Overlay\n\n## Feature phases\n").enabled, false);
  assert.equal(parseOverlay("## Acceptance lock\n\n- Acceptance lock: not yet\n").enabled, false);
});

// ── The Shell's I/O: a stub repository with revisions, runs and artifacts ───

// A zip archive (stored or deflated) the way upload-artifact serves one.
const zipOf = (entries) => {
  const locals = [];
  const centrals = [];
  let off = 0;
  for (const [name, text] of entries) {
    const raw = Buffer.from(text);
    const data = deflateRawSync(raw);
    const n = Buffer.from(name);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8);
    lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(raw.length, 22); lh.writeUInt16LE(n.length, 26);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(8, 10);
    ch.writeUInt32LE(data.length, 20); ch.writeUInt32LE(raw.length, 24); ch.writeUInt16LE(n.length, 28); ch.writeUInt32LE(off, 42);
    locals.push(lh, n, data);
    centrals.push(ch, n);
    off += 30 + n.length + data.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...locals, cd, end]);
};

test("unzip reads an artifact archive", () => {
  const out = unzip(zipOf([["results-parallel.json", "{\"a\":1}"], ["results-serial.json", "{\"b\":2}"]]));
  assert.deepEqual(out.map((e) => [e.name, e.data.toString()]), [["results-parallel.json", "{\"a\":1}"], ["results-serial.json", "{\"b\":2}"]]);
  assert.throws(() => unzip(Buffer.from("not a zip at all, not even close to one")), /not a zip/);
});

/**
 * A repository behind the REST API. `refs` maps a sha to its files; `branch`
 * names the base tip (an array is consumed per read, so the base can move);
 * `pr` is the PR's head sha, body and changed files; `runs` the evidence
 * workflow's runs, each with an optional artifact zip.
 */
function stubRepo({ refs, branch, pr = null, runs = [], open = [], commits = {}, merged = {}, issues = [], comments = {}, gitCommits = {}, compare = {} }) {
  const posted = [];
  const calls = [];
  let tipReads = 0;
  const tip = () => (Array.isArray(branch) ? branch[Math.min(tipReads++, branch.length - 1)] : branch);
  const res = (status, body, { raw = false, link = null } = {}) => ({
    ok: status >= 200 && status < 300, status,
    json: async () => body, text: async () => body, arrayBuffer: async () => body,
    headers: { get: (h) => (h === "link" ? link : null) },
  });
  const fetchImpl = async (url, { method, body }) => {
    const path = url.replace("https://api.github.com/", "");
    calls.push(`${method} ${path}`);
    const u = new URL(url.startsWith("http") ? url : `https://api.github.com/${url}`);
    if (method === "POST") {
      const b = JSON.parse(body);
      posted.push({ path, ...b });
      if (path.endsWith("/dispatches")) return res(204, null);
      if (path === "repos/o/r/issues") return res(201, { number: 900 + posted.length });
      return res(201, {});
    }
    if (method === "PATCH") {
      posted.push({ path, patch: true, ...JSON.parse(body) });
      return res(200, {});
    }
    if (url.startsWith("https://artifacts.example/")) return res(200, runs.find((r) => r.zipUrl === url).zip);
    let m;
    if ((m = path.match(/^repos\/o\/r\/contents\/(.+)\?ref=(.+)$/))) {
      const p = decodeURIComponent(m[1]);
      const files = refs[decodeURIComponent(m[2])];
      if (!files) throw new Error(`unknown ref ${m[2]}`);
      if (p in files && files[p] !== null) return res(200, files[p]);
      const kids = Object.keys(files).filter((k) => files[k] !== null && k.startsWith(`${p}/`) && !k.slice(p.length + 1).includes("/"));
      if (kids.length) return res(200, kids.map((k) => ({ type: "file", name: k.slice(p.length + 1), path: k })));
      return res(404, {});
    }
    if (/^repos\/o\/r\/git\/ref\/heads\/main$/.test(path)) return res(200, { object: { sha: tip() } });
    if (/^repos\/o\/r\/pulls\/1$/.test(u.pathname.slice(1))) return res(200, { number: 1, body: pr.body, labels: [], changed_files: pr.files.length, head: { sha: typeof pr.head === "function" ? pr.head() : pr.head, ref: "feature", repo: { full_name: "o/r" } }, base: { ref: "main", repo: { owner: { login: "TheAnswerManIsHere" } } } });
    if (path.startsWith("repos/o/r/pulls/1/files")) return res(200, pr.files.map((f) => ({ filename: f, status: "modified" })));
    if (path.startsWith("repos/o/r/issues/1/comments")) return res(200, pr.comments ?? []);
    if (path.startsWith("repos/o/r/pulls/1/reviews") || path.startsWith("repos/o/r/pulls/1/comments")) return res(200, []);
    if (path.startsWith("repos/o/r/actions/runs?")) {
      const head = u.searchParams.get("head_sha");
      if (!head) return res(200, { workflow_runs: runs.filter((r) => r.event === u.searchParams.get("event") && r.head_branch === u.searchParams.get("branch")).map(({ zip, zipUrl, ...r }) => r) });
      return res(200, { workflow_runs: runs.filter((r) => r.head_sha === head).map(({ zip, zipUrl, ...r }) => r) });
    }
    if ((m = path.match(/^repos\/o\/r\/actions\/runs\/(\d+)\/artifacts/))) {
      const r = runs.find((x) => String(x.id) === m[1]);
      return res(200, { artifacts: r?.zip ? [{ name: "acceptance-results", expired: false, created_at: "2026-01-01T00:00:00Z", archive_download_url: r.zipUrl }] : [] });
    }
    if ((m = path.match(/^repos\/o\/r\/git\/commits\/([0-9a-z]+)$/))) return gitCommits[m[1]] ? res(200, gitCommits[m[1]]) : res(404, {});
    if ((m = path.match(/^repos\/o\/r\/compare\/(.+)$/))) return res(200, compare[m[1]]);
    if ((m = path.match(/^repos\/o\/r\/commits\/([0-9a-z]+)\/pulls$/))) return res(200, merged[m[1]] ? [merged[m[1]]] : []);
    if ((m = path.match(/^repos\/o\/r\/commits\/([0-9a-z]+)$/))) return res(200, { sha: m[1], parents: [{ sha: commits[m[1]] }] });
    if (path.startsWith("repos/o/r/pulls?")) return res(200, open);
    if ((m = path.match(/^repos\/o\/r\/issues\/(\d+)\/comments/))) return res(200, comments[m[1]] ?? []);
    if (path.startsWith("repos/o/r/issues?")) return res(200, issues);
    throw new Error(`unrouted ${method} ${path}`);
  };
  return { gh: client({ token: "t", fetchImpl }), posted, calls };
}

const evidenceZip = (files, rows) => {
  const ev = evidenceFor(files, rows);
  return zipOf(ev.reports.map((r, i) => [`results-${i}.json`, JSON.stringify(r)]));
};
const run = (id, head, { status = "completed", conclusion = "success", zip = null, at = "2026-01-01T00:00:00Z", attempt = 1 } = {}) =>
  ({ id, name: "Build", head_sha: head, status, conclusion, created_at: at, run_attempt: attempt, zip, zipUrl: `https://artifacts.example/${id}` });

// Increment 1 as a live PR: base B0, head H1.
const liveIncrement = ({ runs = (resultFiles) => [run(10, HEAD, { zip: evidenceZip(resultFiles) })], branch = "b0", head = HEAD } = {}) => {
  const base = baseFiles();
  const changes = increment1();
  const resultFiles = prFiles(base, changes);
  return stubRepo({
    refs: { b0: base, b1: base, [HEAD]: resultFiles },
    branch,
    pr: { head, body: deliveryBody(1), files: Object.keys(changes) },
    runs: runs(resultFiles),
  });
};

test("I/O lock: a delivery PR with evidence posts success naming the base lock", async () => {
  const s = liveIncrement();
  const r = await evaluate({ gh: s.gh, repo: "o/r", pr: 1 });
  assert.equal(r.posted, "success", `${r.out.description}\n${r.out.lines.join("\n")}`);
  assert.match(s.posted.at(-1).description, new RegExp(`lock ${lockHash(treeOf(baseFiles()), OVERLAY).slice(0, 7)}$`));
});

test("I/O lock: a gate run before Build completes is pending; after completion it decides", async () => {
  let s = liveIncrement({ runs: () => [run(10, HEAD, { status: "in_progress", conclusion: null })] });
  let r = await evaluate({ gh: s.gh, repo: "o/r", pr: 1 });
  assert.equal(r.posted, "pending");
  assert.equal(s.posted.at(-1).description, "waiting for acceptance evidence");
  s = liveIncrement();
  r = await evaluate({ gh: s.gh, repo: "o/r", pr: 1 });
  assert.equal(r.posted, "success");
});

test("I/O lock: a superseded head's run is not evidence for the new head", async () => {
  const s = liveIncrement({ runs: (f) => [run(10, "c".repeat(40), { zip: evidenceZip(f) })] });
  const r = await evaluate({ gh: s.gh, repo: "o/r", pr: 1 });
  assert.equal(r.posted, "pending");
});

test("I/O lock: a failed run fails, and a recovered rerun (same run, a later attempt) passes", async () => {
  let s = liveIncrement({ runs: () => [run(10, HEAD, { conclusion: "failure" })] });
  assert.equal((await evaluate({ gh: s.gh, repo: "o/r", pr: 1 })).posted, "failure");
  s = liveIncrement({ runs: (f) => [run(10, HEAD, { attempt: 2, zip: evidenceZip(f) })] });
  assert.equal((await evaluate({ gh: s.gh, repo: "o/r", pr: 1 })).posted, "success");
});

test("I/O lock: two Build completions close together read the newest run for the head", async () => {
  // An older run failed; a newer one for the same head passed. Either
  // completion's gate run reaches the same decision.
  const s = liveIncrement({ runs: (f) => [run(10, HEAD, { conclusion: "failure", at: "2026-01-01T00:00:00Z" }), run(11, HEAD, { zip: evidenceZip(f), at: "2026-01-01T00:05:00Z" })] });
  assert.equal((await evaluate({ gh: s.gh, repo: "o/r", pr: 1 })).posted, "success");
  const t2 = liveIncrement({ runs: (f) => [run(11, HEAD, { zip: evidenceZip(f), at: "2026-01-01T00:00:00Z" }), run(12, HEAD, { status: "queued", conclusion: null, at: "2026-01-01T00:05:00Z" })] });
  assert.equal((await evaluate({ gh: t2.gh, repo: "o/r", pr: 1 })).posted, "pending");
});

test("I/O lock: a base change during an evaluation is evaluated again against the new base", async () => {
  // The base tip reads b0, then b1 (moved, same lock), then b1 again.
  const s = liveIncrement({ branch: ["b0", "b1", "b1", "b1"] });
  const r = await evaluate({ gh: s.gh, repo: "o/r", pr: 1 });
  assert.equal(r.posted, "success");
  assert.ok(s.calls.filter((c) => /git\/ref\/heads\/main/.test(c)).length >= 3, "the base was re-read");
  // A base that never settles is left pending for the push's re-evaluation.
  const restless = liveIncrement({ branch: ["b0", "b1", "b0", "b1", "b0", "b1", "b0"] });
  const r2 = await evaluate({ gh: restless.gh, repo: "o/r", pr: 1 });
  assert.equal(r2.posted, "pending");
  assert.deepEqual(restless.posted.map((p) => p.state), ["pending"]);
});

test("I/O lock: a repository without the overlay declaration is not read for the lock", async () => {
  const files = baseFiles();
  delete files["docs/ai-context/overlay-declarations.md"];
  const s = stubRepo({ refs: { b0: files, [HEAD]: files }, branch: "b0", pr: { head: HEAD, body: "", files: ["app/x.ts"] } });
  const r = await evaluate({ gh: s.gh, repo: "o/r", pr: 1 });
  assert.equal(r.posted, "success");
  assert.ok(!s.calls.some((c) => /actions\/runs/.test(c)), "no evidence read");
  assert.doesNotMatch(s.posted.at(-1).description, /lock/);
});

// ── push to main: fan-out and the after-merge audit ─────────────────────────

const pushEvent = (after) => ({ ref: "refs/heads/main", after, repository: { default_branch: "main", owner: { login: "TheAnswerManIsHere" } } });

test("push: a lock change sets every open PR pending before re-evaluating each in its own group", async () => {
  const p = baseFiles();
  const c = prFiles(p, increment1());
  const s = stubRepo({
    refs: { p0: p, c1: c }, branch: "c1", commits: { c1: "p0" },
    open: [{ number: 5, head: { sha: "h5" } }, { number: 6, head: { sha: "h6" } }],
  });
  const w = await watchMain({ gh: s.gh, repo: "o/r", event: pushEvent("c1") });
  assert.deepEqual(w.fanned, [5, 6]);
  const kinds = s.posted.map((x) => (x.path.endsWith("/dispatches") ? `dispatch ${x.inputs.pr}` : `${x.state} ${x.path.split("/").pop()}`));
  assert.deepEqual(kinds, ["pending h5", "pending h6", "dispatch 5", "dispatch 6"]);
  assert.equal(w.issue, null, "a strengthening move opens no issue");
});

test("push: a base change outside the locked set re-evaluates nothing", async () => {
  const p = baseFiles();
  const s = stubRepo({ refs: { p0: p, c1: prFiles(p, { "app/x.ts": "y" }) }, branch: "c1", commits: { c1: "p0" }, open: [{ number: 5, head: { sha: "h5" } }] });
  const w = await watchMain({ gh: s.gh, repo: "o/r", event: pushEvent("c1") });
  assert.deepEqual(w.fanned, []);
  assert.deepEqual(s.posted, []);
});

test("audit: a merged unauthorised change to the parent's locked set opens one issue", async () => {
  const p = baseFiles();
  const c = prFiles(p, lockedEdits["a weakened listed helper"]);
  const mk = (issues = []) => stubRepo({ refs: { p0: p, c1: c }, branch: "c1", commits: { c1: "p0" }, merged: { c1: { number: 42, merge_commit_sha: "c1", merged_at: "x", head: { sha: HEAD } } }, issues });
  const s = mk();
  const w = await watchMain({ gh: s.gh, repo: "o/r", event: pushEvent("c1") });
  const made = s.posted.filter((x) => x.path === "repos/o/r/issues");
  assert.equal(made.length, 1);
  assert.match(made[0].title, /unauthorised change in c1.*PR #42/);
  assert.deepEqual(made[0].labels, [AUDIT_LABEL]);
  assert.match(made[0].body, /helpers\/share\.ts/);
  assert.ok(w.issue);
  // The same push audited again (a rerun) opens no second issue.
  const again = mk([{ number: 950, title: made[0].title }]);
  await watchMain({ gh: again.gh, repo: "o/r", event: pushEvent("c1") });
  assert.equal(again.posted.filter((x) => x.path === "repos/o/r/issues").length, 0);
});

test("audit: an authorised amendment opens no issue", async () => {
  const p = baseFiles();
  const c = prFiles(p, lockedEdits["a weakened listed helper"]);
  const diff = lockedDiffHash(lockedChanges(treeOf(p), treeOf(c), OVERLAY), treeOf(p), treeOf(c));
  const s = stubRepo({
    refs: { p0: p, c1: c }, branch: "c1", commits: { c1: "p0" },
    merged: { c1: { number: 42, merge_commit_sha: "c1", merged_at: "x", head: { sha: HEAD } } },
    comments: { 42: [amendment("Astra", { diff }), amendment("Fable", { diff })] },
  });
  const w = await watchMain({ gh: s.gh, repo: "o/r", event: pushEvent("c1") });
  assert.equal(w.issue, null);
  assert.equal(s.posted.filter((x) => x.path === "repos/o/r/issues").length, 0);
});

test("push: not the default branch, or the lock not enabled, does nothing", async () => {
  const s = stubRepo({ refs: { p0: baseFiles(), c1: baseFiles() }, branch: "c1", commits: { c1: "p0" } });
  assert.deepEqual((await watchMain({ gh: s.gh, repo: "o/r", event: { ...pushEvent("c1"), ref: "refs/heads/other" } })).fanned, []);
  const off = baseFiles();
  delete off["docs/ai-context/overlay-declarations.md"];
  const s2 = stubRepo({ refs: { p0: off, c1: off }, branch: "c1", commits: { c1: "p0" } });
  await watchMain({ gh: s2.gh, repo: "o/r", event: pushEvent("c1") });
  assert.deepEqual(s2.posted, []);
});

test("ordering: the new triggers share the per-PR concurrency group; a push runs alone", () => {
  assert.equal(prNumber("workflow_run", { workflow_run: { pull_requests: [{ number: 9 }] } }), 9);
  assert.equal(prNumber("workflow_run", { workflow_run: { pull_requests: [] } }), null);
  const candidates = [join(here, "../../.github/workflows/review-gate.yml"), join(here, "../../../.github/workflows/review-gate.yml")];
  const yml = readFileSync(candidates.find((p) => existsSync(p) && /review-gate\.mjs/.test(readFileSync(p, "utf8"))), "utf8");
  assert.match(yml, /workflow_run:\s*\n\s*workflows: \[Build\]\s*\n\s*types: \[completed\]/);
  assert.match(yml, /push:\s*\n\s*branches: \[main\]/);
  const group = yml.match(/group: (.+)/)[1];
  for (const key of ["github.event.pull_request.number", "github.event.issue.number", "inputs.pr", "github.event.workflow_run.pull_requests[0].number"]) assert.ok(group.includes(key), key);
  assert.match(group, /github\.run_id/, "a push run never shares, and so never displaces, a PR's group");
});

// ── Lock drift: a locked change on the base that touches nothing the PR does ─
// (PLAN_LOCK_DRIFT.md). The PR delivers `share` increment 1, tested on `b0`.
// Meanwhile the base gained a change to another feature, `draw`.

const DRIFT_MD = OVERLAY_MD.replace("- Evidence artifact: `acceptance-results`", "- Evidence artifact: `acceptance-results`\n- Lock drift: disjoint\n- Execution paths: `e2e/lanes.json`");
const OVERLAY_FILE = "docs/ai-context/overlay-declarations.md";
const DRAW = ".agents/acceptance/draw.json";
const DRAW_SPEC = "e2e/acceptance/draw.spec.ts";
const DRAW_HELPER = "e2e/acceptance/helpers/draw.ts";
const D1 = { file: DRAW_SPEC, title: "PI-1 a member draws" };
const D2 = { file: DRAW_SPEC, title: "PI-2 the drawing is kept" };
const drawManifest = ({ states = {}, extra = {}, helpers = [DRAW_HELPER] } = {}) => JSON.stringify({
  feature: "draw", private: "PLAN_DRAW.md", digests: ["d".repeat(64)], builtThrough: 0, helpers,
  items: { "PI-1": { increment: 1, state: states["PI-1"] ?? "pending", tests: [D1] }, "PI-2": { increment: 2, state: states["PI-2"] ?? "required", tests: [D2] }, ...extra },
});
const driftBase = (over = {}) => baseFiles({ [OVERLAY_FILE]: DRIFT_MD, [DRAW]: drawManifest(), [DRAW_SPEC]: "draw v1", [DRAW_HELPER]: "helper v1", ...over });
const DRAW_MOVED = { [DRAW_SPEC]: "draw v2", "app/draw.ts": "v2" };
const MERGE = "b".repeat(40);

/** A PR tested on `then`, evaluated after the base gained `moved`. */
const drifted = ({ then = driftBase(), moved = DRAW_MOVED, changes = increment1(), rows, body = deliveryBody(1), comments = [], commitHashes = [MERGE], parents = ["b0", HEAD], cmp = {}, mergeBody } = {}) => {
  const now = prFiles(then, moved);
  const tested = prFiles(then, changes);
  const reports = evidenceFor(tested, rows).reports;
  const all = commitHashes.map((h, i) => ({ ...(reports[i] ?? { suites: [] }), config: h === undefined ? {} : { metadata: { ci: { commitHash: h } } } }));
  return stubRepo({
    refs: { b0: then, b1: now, [HEAD]: tested }, branch: "b1",
    pr: { head: HEAD, body, files: Object.keys(changes), comments },
    runs: [run(10, HEAD, { zip: zipOf(all.map((x, i) => [`r${i}.json`, JSON.stringify(x)])) })],
    gitCommits: { [MERGE]: mergeBody ?? { sha: MERGE, parents: parents.map((sha) => ({ sha })) } },
    compare: { "b0...b1": { status: "ahead", files: Object.keys(moved).map((filename) => ({ filename })), ...cmp } },
  });
};
const gateOn = async (opts) => {
  const s = drifted(opts);
  const r = await evaluate({ gh: s.gh, repo: "o/r", pr: 1 });
  return { ...r.out, posted: s.posted.at(-1), calls: s.calls };
};
const restarts = async (opts, why) => {
  const r = await gateOn(opts);
  fails(r, why);
  assert.match(r.lines.join("\n") + r.description, /merge `main` in/);
};

test("drift: a disjoint locked change keeps the PR's results, says what they do not cover, and names the current lock last", async () => {
  const r = await gateOn();
  passes(r);
  const lock = lockHash(treeOf(prFiles(driftBase(), DRAW_MOVED)), OVERLAY).slice(0, 7);
  assert.ok(r.posted.description.endsWith(` · 2 changed tests not run · lock ${lock}`), r.posted.description);
  assert.match(r.lines.join("\n"), /draw PI-1: "PI-1 a member draws" \(its spec changed\)/);
});

test("drift: without the declaration the older lock is refused, and nothing more is read", async () => {
  const off = driftBase({ [OVERLAY_FILE]: OVERLAY_MD });
  const r = await gateOn({ then: off });
  fails(r, /merge `main` in/);
  assert.ok(!r.calls.some((c) => /compare|git\/commits/.test(c)));
});

test("drift 1: the declaration must have stood on the tested base too", () =>
  restarts({ then: driftBase({ [OVERLAY_FILE]: OVERLAY_MD }), moved: { ...DRAW_MOVED, [OVERLAY_FILE]: DRIFT_MD } }, /not declared on the base the run tested/));

test("drift 2: the run is judged whole against what it tested, whatever changed since", async () => {
  const rest = [[CANARY, "pass", "canary"], [T["PI-1"], "pass"], [T["PI-2"], "pending"], [T["MNC-1"], "pass"]];
  const promoted = { ...DRAW_MOVED, [DRAW]: drawManifest({ states: { "PI-1": "required" } }) };
  for (const [bad, why] of [["skipped", /was skipped/], ["fail-outside", /outside its obligation/]]) {
    await restarts({ rows: [...rest, [D1, bad], [D2, "pass"]], moved: promoted }, why);
  }
  await restarts({ rows: [...rest, [D2, "pass"]], moved: promoted }, /missing from the results/);
  await restarts({ rows: [...rest, [D2, "pass"]], moved: { [DRAW]: null, [DRAW_SPEC]: null } }, /missing from the results/);
  // A valid pending failure since promoted is simply not covered.
  const ok = await gateOn({ moved: promoted });
  passes(ok);
  assert.match(ok.lines.join("\n"), /pending → required/);
});

test("drift 3: a base history that cannot be listed whole is refused", async () => {
  await restarts({ cmp: { files: Array.from({ length: 300 }, (_, i) => ({ filename: `docs/${i}.md` })) } }, /cannot be listed whole/);
  await restarts({ cmp: { status: "diverged" } }, /cannot be listed whole/);
});

test("drift 4: a PR that changes how the tests run is refused", () =>
  restarts({ changes: { ...increment1(), "e2e/lanes.json": "{}" } }, /changes how the tests run/));

test("drift 5: a changed fixture is refused on either side, an agreed change included", async () => {
  await restarts({ moved: { ...DRAW_MOVED, [FIXTURE]: "v2" } }, /fixture changed/);
  const changes = { ...increment1(), [FIXTURE]: "v2" };
  const now = prFiles(driftBase(), DRAW_MOVED);
  const overlay = parseOverlay(DRIFT_MD);
  const result = prFiles(now, changes);
  const diff = lockedDiffHash(lockedChanges(treeOf(now), treeOf(result), overlay), treeOf(now), treeOf(result));
  await restarts({ changes, comments: [amendment("Astra", { diff }), amendment("Fable", { diff })] }, /fixture changed/);
});

test("drift 6: a product or locked file changed on both sides is refused, a rename's old name included; a document is not", async () => {
  await restarts({ moved: { ...DRAW_MOVED, "app/share.ts": "main's" } }, /both this PR and the base changed `app\/share\.ts`/);
  await restarts({ cmp: { files: [{ filename: DRAW_SPEC }, { filename: "app/other.ts", previous_filename: "app/share.ts" }] } }, /both this PR and the base changed/);
  passes(await gateOn({ changes: { ...increment1(), "docs/a.md": "x" }, moved: { ...DRAW_MOVED, "docs/a.md": "y" } }));
});

test("drift 7: a spec or helper of a feature the PR delivers is refused when the base changed it", async () => {
  await restarts({ moved: { ...DRAW_MOVED, [HELPER]: "v2" } }, /helpers\/share\.ts`, which/);
  await restarts({ moved: { ...DRAW_MOVED, [SPEC2]: "v2" } }, /share-card\.spec\.ts`, which/);
  // The other way round: the PR edits a helper, the base its spec.
  const now = prFiles(driftBase(), DRAW_MOVED);
  const changes = { [DRAW_HELPER]: "helper v2" };
  const result = prFiles(now, changes);
  const diff = lockedDiffHash(lockedChanges(treeOf(now), treeOf(result), OVERLAY), treeOf(now), treeOf(result));
  await restarts({ changes, body: "Oracle source: bugfix Tier A", comments: [amendment("Astra", { diff }), amendment("Fable", { diff })] }, /draw\.spec\.ts`, which/);
});

test("drift: a run that does not say, once, which merge of this head it tested is refused", async () => {
  await restarts({ commitHashes: [undefined] }, /do not name one merge commit/);
  await restarts({ commitHashes: [MERGE, "c".repeat(40)] }, /do not name one merge commit/);
  await restarts({ commitHashes: [MERGE, undefined] }, /do not name one merge commit/);
  await restarts({ parents: ["b0", "f".repeat(40)] }, /not a merge of this head/);
  await restarts({ parents: ["b0"] }, /not a merge of this head/);
});

test("drift: a new test, a changed helper and a removed feature are counted as they are", async () => {
  const D3 = { file: "e2e/acceptance/draw-new.spec.ts", title: "PI-3 the drawing is shared" };
  const added = await gateOn({ moved: { [D3.file]: "x", [DRAW]: drawManifest({ extra: { "PI-3": { increment: 2, state: "pending", tests: [D3] } } }) } });
  passes(added);
  assert.match(added.description, /· 1 changed test not run ·/);
  assert.match(added.lines.join("\n"), /PI-3 the drawing is shared" \(new\)/);
  const helper = await gateOn({ moved: { [DRAW_HELPER]: "helper v2" } });
  assert.match(helper.description, /· 2 changed tests not run ·/);
  const gone = await gateOn({ moved: { [DRAW]: null, [DRAW_SPEC]: null, [DRAW_HELPER]: null } });
  passes(gone);
  assert.match(gone.description, /· 0 changed tests not run ·/);
});

test("drift: the count and the lock survive the 140-character cap", () => {
  const base = driftBase();
  const now = prFiles(base, DRAW_MOVED);
  const changes = increment1();
  const overlay = parseOverlay(DRIFT_MD);
  const f = accFacts({ base: now, changes, body: deliveryBody(1), evidence: evidenceFor(prFiles(base, changes)), labels: [WAIVER_LABEL], comments: [{ id: 1, created_at: "2026-01-01T00:00:00Z", user: OWNER, body: `Review gate waived: ${"a long reason ".repeat(20)}` }] });
  f.acceptance.overlay = overlay;
  f.acceptance.tested = { overlay, base: treeOf(base), result: treeOf(prFiles(base, changes)), drift: Object.keys(DRAW_MOVED) };
  const r = decide(f);
  passes(r);
  // The same facts without the declaration: today's rule.
  f.acceptance.overlay = OVERLAY;
  fails(decide(f), /merge `main` in/);
  assert.equal(r.description.length, 140);
  assert.match(r.description, /… · 2 changed tests not run · lock [0-9a-f]{7}$/);
});

test("drift: a read that fails is today's rule, saying so", async () => {
  const gh = { maybe: async () => { throw new Error("HTTP 502"); } };
  const r = await readTested(gh, "o/r", { reports: [{ config: { metadata: { ci: { commitHash: MERGE } } } }], head: HEAD, headRepo: "o/r", baseSha: "b1", changed: new Set(), base: {}, result: {}, overlay: parseOverlay(DRIFT_MD) });
  assert.match(r.why, /could not be read \(HTTP 502\)/);
});

test("push: withdrawing the declaration re-decides every open PR, though the lock is unchanged", async () => {
  const p = driftBase();
  const s = stubRepo({ refs: { p0: p, c1: prFiles(p, { [OVERLAY_FILE]: OVERLAY_MD }) }, branch: "c1", commits: { c1: "p0" }, open: [{ number: 5, head: { sha: "h5" } }] });
  assert.deepEqual((await watchMain({ gh: s.gh, repo: "o/r", event: pushEvent("c1") })).fanned, [5]);
  assert.equal(s.posted[0].state, "pending");
});

// The default branch's own run, held to its own commit's lock.
const SHA_M = "e".repeat(40);
const mainRun = (id, over = {}) => ({ ...run(id, SHA_M, over), event: "push", head_branch: "main", head_repository: { full_name: "o/r" }, ...(over.sha ? { head_sha: over.sha } : {}) });
const onMain = async (r, { files = driftBase(), more = [], ...rest } = {}) => {
  const s = stubRepo({ refs: { [SHA_M]: files }, branch: SHA_M, runs: [r, ...more], ...rest });
  const { zip, zipUrl, ...wr } = r;
  const out = await reconcileMain({ gh: s.gh, repo: "o/r", event: { workflow_run: wr, repository: { default_branch: "main" } } });
  return { ...out, posted: s.posted, issues: s.posted.filter((x) => x.path === "repos/o/r/issues") };
};
const openIssue = (id, attempt = 1) => ({ number: 70, body: `x\n<!-- acceptance-main: run ${id} attempt ${attempt} -->` });

test("default branch: a full run that accounts for every locked test opens nothing", async () => {
  const r = await onMain(mainRun(20, { zip: evidenceZip(driftBase()) }));
  assert.equal(r.state, "success");
  assert.deepEqual(r.posted, []);
});

test("default branch: a green run holding a broken pending failure opens one issue, and a second adds to it", async () => {
  const rows = [[CANARY, "pass", "canary"], [T["PI-1"], "fail-outside"], [T["PI-2"], "pending"], [T["MNC-1"], "pass"], [D1, "pending"], [D2, "pass"]];
  const zip = evidenceZip(driftBase(), rows);
  const r = await onMain(mainRun(20, { zip }));
  assert.equal(r.issues.length, 1);
  assert.deepEqual(r.issues[0].labels, [MAIN_LABEL]);
  assert.match(r.issues[0].body, /PI-1.*outside its obligation/);
  const again = await onMain(mainRun(21, { zip }), { issues: [openIssue(20)] });
  assert.equal(again.issues.length, 0);
  assert.match(again.posted.find((x) => x.patch).body, /run 21 attempt 1/);
});

test("default branch: missing reports are a problem unless a pull request's run on the identical tree is proved", async () => {
  const files = driftBase();
  const reports = evidenceFor(files).reports.map((x) => ({ ...x, config: { metadata: { ci: { commitHash: MERGE } } } }));
  const prRun = run(9, HEAD, { zip: zipOf(reports.map((x, i) => [`r${i}.json`, JSON.stringify(x)])) });
  const merged = { [SHA_M]: { number: 3, merge_commit_sha: SHA_M, head: { sha: HEAD } } };
  const trees = (a, b) => ({ [SHA_M]: { tree: { sha: a } }, [MERGE]: { tree: { sha: b } } });
  const proved = await onMain(mainRun(20), { more: [prRun], merged, gitCommits: trees("t1", "t1") });
  assert.equal(proved.state, "success");
  assert.match(proved.from, /run 9/);
  for (const opts of [{ more: [prRun], merged, gitCommits: trees("t1", "t2") }, { more: [], merged, gitCommits: trees("t1", "t1") }, { more: [prRun], gitCommits: trees("t1", "t1") }]) {
    const r = await onMain(mainRun(20), opts);
    assert.equal(r.issues.length, 1);
    assert.match(r.issues[0].body, /no acceptance results artifact/);
  }
});

test("default branch: a failed run is reported; a cancelled one only when no newer commit's run replaced it", async () => {
  assert.match((await onMain(mainRun(20, { conclusion: "failure" }))).issues[0].body, /concluded failure/);
  const cancelled = mainRun(20, { conclusion: "cancelled" });
  assert.equal((await onMain(cancelled)).issues.length, 1);
  const newer = mainRun(21, { at: "2026-01-01T00:05:00Z", sha: "9".repeat(40), status: "in_progress", conclusion: null });
  const r = await onMain(cancelled, { more: [newer] });
  assert.equal(r.replacedBy, 21);
  assert.deepEqual(r.posted, []);
});

test("default branch: only a later run, or a later attempt, that accounts for every test closes the issue", async () => {
  const zip = evidenceZip(driftBase());
  const closes = async (r, issue) => (await onMain(r, { issues: [issue] })).posted.some((x) => x.patch && x.state === "closed");
  assert.equal(await closes(mainRun(21, { zip }), openIssue(20)), true);
  assert.equal(await closes(mainRun(20, { zip, attempt: 2 }), openIssue(20, 1)), true);
  assert.equal(await closes(mainRun(19, { zip }), openIssue(20)), false);
  assert.equal(await closes(mainRun(20, { zip }), openIssue(20)), false);
});

test("default branch: nothing is read past the overlay without the declaration, and another branch's or event's run is ignored", async () => {
  assert.equal((await onMain(mainRun(20), { files: driftBase({ [OVERLAY_FILE]: OVERLAY_MD }) })).state, null);
  assert.equal((await onMain({ ...mainRun(20), head_branch: "feature" })).state, null);
  assert.equal((await onMain({ ...mainRun(20), event: "pull_request" })).state, null);
});

test("wiring: only the default branch's Build completion reaches the job that may write an issue", () => {
  const candidates = [join(here, "../../.github/workflows/review-gate.yml"), join(here, "../../../.github/workflows/review-gate.yml")];
  const yml = readFileSync(candidates.find((p) => existsSync(p) && /review-gate\.mjs/.test(readFileSync(p, "utf8"))), "utf8");
  const job = (name) => yml.split(new RegExp(`^  ${name}:$`, "m"))[1].split(/^  [\w-]+:$/m)[0];
  const cond = (j) => j.match(/^    if: (.+)$/m)[1];
  const events = `contains(fromJSON('["push","schedule","workflow_dispatch"]'), github.event.workflow_run.event)`;
  assert.ok(cond(job("gate")).includes(`!${events}`));
  const main = job("reconcile-main");
  for (const c of ["github.event_name == 'workflow_run'", events, "github.event.workflow_run.head_branch == github.event.repository.default_branch"]) assert.ok(cond(main).includes(c), c);
  for (const p of ["contents: read", "pull-requests: read", "actions: read", "issues: write"]) assert.ok(main.includes(`      ${p}\n`), p);
  assert.ok(!/statuses:|contents: write/.test(main));
  // Its runs share one issue, so they take turns, and no waiting verdict is dropped (PR #381 round 1).
  assert.match(main, /^    concurrency:\n      group: review-gate-reconcile-main\n      queue: max\n/m);
  assert.ok(!/cancel-in-progress/.test(main));
  assert.match(job("gate"), /issues: read/);
});

// ── `Evidence due: release`: a PR owes no results; the full run answers ──────
// (David, 2026-12-25.) The locked tests run whole on the default branch.

const RELEASE_MD = OVERLAY_MD.replace("- Evidence artifact: `acceptance-results`", "- Evidence artifact: `acceptance-results`\n- Evidence due: release");
const releaseBase = (over = {}) => driftBase({ [OVERLAY_FILE]: RELEASE_MD, ...over });
const releasePr = async (changes) => {
  const base = releaseBase();
  const s = stubRepo({
    refs: { b0: base, [HEAD]: prFiles(base, changes) }, branch: "b0",
    pr: { head: HEAD, body: deliveryBody(1), files: Object.keys(changes), comments: [] }, runs: [],
  });
  return (await evaluate({ gh: s.gh, repo: "o/r", pr: 1 })).out;
};

test("release: a PR with no Build results passes, and says its tests did not run here", async () => {
  const r = await releasePr(increment1());
  passes(r);
  assert.match(r.lines.join("\n"), /not run on this PR/);
});

test("release: a changed locked test still needs both assessors, and delivery is still judged", async () => {
  fails(await releasePr({ ...increment1(), [DRAW_SPEC]: "draw weakened" }), /without both assessors' agreement/);
  const { [Object.keys(increment1()).find((p) => p.endsWith(".json"))]: _, ...undelivered } = increment1();
  fails(await releasePr(undelivered), /must set builtThrough/);
});

test("release: the scheduled and requested runs answer for the lock on the default branch, a push does not", async () => {
  const files = releaseBase();
  const full = (id, event, over) => ({ ...mainRun(id, over), event });
  const on = (wr) => onMain(wr, { files });
  for (const event of ["schedule", "workflow_dispatch"]) {
    assert.equal((await on(full(20, event, { zip: evidenceZip(files) }))).state, "success", event);
    assert.equal((await on(full(20, event, { conclusion: "failure" }))).state, "failure", event);
  }
  assert.equal((await on(full(20, "push", { conclusion: "failure" }))).state, null);
  assert.equal((await onMain(full(20, "schedule", { conclusion: "failure" }))).state, null, "without the declaration a scheduled run answers for nothing");
});

test("release: a complete run's completion is routed to the lock, and a manual gate run stays a pull request's", () => {
  for (const event of ["push", "schedule", "workflow_dispatch"]) assert.equal(route("workflow_run", { workflow_run: { event } }), "reconcile", event);
  assert.equal(route("workflow_run", { workflow_run: { event: "pull_request" } }), "pull-request");
  assert.equal(route("workflow_dispatch", { inputs: { pr: "5" } }), "pull-request");
  assert.equal(route("push", {}), "watch");
});

test("release: a complete run with no reports fails, even beside a pull request's on the identical tree", async () => {
  const files = releaseBase();
  const reports = evidenceFor(files).reports.map((x) => ({ ...x, config: { metadata: { ci: { commitHash: MERGE } } } }));
  const prRun = run(9, HEAD, { zip: zipOf(reports.map((x, i) => [`r${i}.json`, JSON.stringify(x)])) });
  const merged = { [SHA_M]: { number: 3, merge_commit_sha: SHA_M, head: { sha: HEAD } } };
  const r = await onMain({ ...mainRun(20), event: "schedule" }, { files, more: [prRun], merged, gitCommits: { [SHA_M]: { tree: { sha: "t1" } }, [MERGE]: { tree: { sha: "t1" } } } });
  assert.equal(r.state, "failure");
  assert.match(r.problems.join("\n"), /no acceptance results artifact/);
});

test("release: withdrawing the declaration re-decides every open PR, for either policy it returns to", async () => {
  for (const md of [OVERLAY_MD, DRIFT_MD]) {
    const p = releaseBase();
    const s = stubRepo({ refs: { p0: p, c1: prFiles(p, { [OVERLAY_FILE]: md }) }, branch: "c1", commits: { c1: "p0" }, open: [{ number: 5, head: { sha: "h5" } }] });
    assert.deepEqual((await watchMain({ gh: s.gh, repo: "o/r", event: pushEvent("c1") })).fanned, [5]);
    assert.equal(s.posted[0].state, "pending");
  }
});
