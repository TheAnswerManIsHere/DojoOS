#!/usr/bin/env node
// SYNCED FROM KITT — do not edit in a consumer repo. Local edits are overwritten by the next sync and their reasoning is lost; change KITT instead.
/**
 * The review gate ("Devon", KITT #293): a required commit status that fails a
 * pull request while a Codex findings round lacks its two independent
 * assessments.
 *
 * PUSH ORDER IS NOTED, NOT ENFORCED (David, 2026-11-25, plan amendment 1).
 * A push that landed after a findings review and before both of its
 * assessments used to fail the gate until David waived it, and he always
 * did: the gate cannot tell a fix from an unrelated commit, and a waiver
 * cannot undo a push already made. Such a push is now listed as a note in
 * the summary and counted in a passing status's description. "No fix is
 * written before the assessments" stays a working rule (`claude-core.md`,
 * *The write-gate rule*), and an early push is disclosed by the builder.
 *
 * THREAT MODEL: the builder's own mistakes, never deliberate bypass
 * (`agents-core.md`, *Important product principles*). Assessments, a waiver's
 * reason and amendment verdicts count only from the trusted person's login
 * (`trustedLogin` in `machinery.mjs`), which is also the builder's: it keeps out
 * everyone else who can comment, and never tells David from the builder. The waiver label is
 * David's, by agreement, not by mechanism, and it is for assessors that
 * genuinely cannot run.
 *
 * ASYNCHRONOUS, NOT A VETO (approval item 3). Until a run publishes `pending`
 * on the current head, an earlier success may stand. After it, an incomplete
 * evaluation leaves `pending` or `error`, never `success`. The pre-merge
 * live-state read in close-out remains necessary.
 *
 * Inputs it reads, and the plan decisions they come from
 * (`docs/plans/PLAN_REVIEW_GATE.md` in KITT):
 *   - the PR body's `Review class:` line (decision 1);
 *   - the waiver label plus a `Review gate waived:` comment (decision 2);
 *   - Codex connector reviews and the review comments they own (decision 3);
 *   - `review-proxy.mjs`'s assessment comments (decision 4);
 *   - the head branch's push history from the activity API (decision 5),
 *     read only to note early pushes (amendment 1); unreadable history is
 *     a note, never an error.
 * On a pull request it writes one thing: a commit status, context `Review
 * gate` (decision 6). On the default branch it keeps the acceptance lock's
 * two issues: `watchMain`'s audit, and `reconcileMain`'s, which is what makes
 * it safe to keep a PR's results across a disjoint locked change
 * (`docs/plans/PLAN_LOCK_DRIFT.md` in KITT).
 */
import { readFileSync, appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { inflateRawSync } from "node:zlib";
import {
  decideAcceptance, parseOverlay, parseManifest, parseOracle, amendmentVerdict, auditMerge, treeOf,
  lockHash, namesOlderLock, reconcileCommit, MANIFEST_DIR, OVERLAY_PATH, AUDIT_LABEL, MAIN_LABEL,
} from "./acceptance-lock.mjs";
import { trustedLogin, sameLogin } from "./machinery.mjs";

export const CONTEXT = "Review gate";
export const WAIVER_LABEL = "review-gate: waived by David";
export const EXEMPT_CLASSES = ["trivial", "sync", "registry", "prototype"];
const CONNECTOR = /^chatgpt-codex-connector(\[bot\])?$/;
// Measured on Overhype.me PR #915: "**Reviewed commit:** `139cadbd65`".
const REVIEWED_COMMIT = /\*\*Reviewed commit:\*\*\s*`([0-9a-f]{7,40})`/i;
// GitHub's own record of the commit a review was submitted against.
const SHA = /^[0-9a-f]{40}$/i;
const ASSESSORS = ["Astra", "Fable"];
// Written by review-proxy.mjs `prComment`: "## Astra — round 1",
// "## Fable — round 2, follow-up 1", and a failed dispatch's
// "## Astra — round 1: **dispatch failed**".
const HEADER = /^##\s+(Astra|Fable)\s+—\s+round\s+(\d+)(?:,\s*follow-up\s+(\d+))?(:\s*\*\*dispatch failed\*\*)?\s*$/;
// Events in the activity API that move the branch. A branch's first push is
// recorded as `branch_creation`, not `push` (probe, KITT #293 step 1), and a
// pull request merged into the head branch as `pr_merge` or
// `merge_queue_merge` (Codex, Overhype.me PR #918). Only `branch_deletion`
// moves nothing that can carry a fix.
const MOVES = new Set(["push", "branch_creation", "force_push", "pr_merge", "merge_queue_merge"]);

const t = (iso) => Date.parse(iso);
const short = (sha) => String(sha).slice(0, 7);

/** Two abbreviations name the same commit when one prefixes the other, over ≥ 7 characters. */
export function sameCommit(a, b) {
  if (!a || !b) return false;
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  const n = Math.min(x.length, y.length);
  return n >= 7 && x.slice(0, n) === y.slice(0, n);
}

/** The exempt class the PR body declares, or null. A line of its own; nothing else is inferred. */
export function exemptClass(body) {
  const m = String(body ?? "").replace(/\r/g, "").match(/^[ \t]*Review class:[ \t]*([a-z]+)[ \t]*$/im);
  if (!m) return null;
  const c = m[1].toLowerCase();
  return EXEMPT_CLASSES.includes(c) ? c : null;
}

/** The waiver's reason, or null: the label AND a comment starting `Review gate waived:` with text after it. */
export function waiverReason(labels, comments) {
  if (!labels.includes(WAIVER_LABEL)) return null;
  for (const c of [...comments].sort((a, b) => t(b.created_at) - t(a.created_at))) {
    const m = String(c.body ?? "").replace(/\r/g, "").match(/^\s*Review gate waived:[ \t]*(\S[^\n]*)/);
    if (m) return m[1].trim();
  }
  return null;
}

/** An assessment comment's facts, or null when the comment is not one. */
export function parseAssessment(comment) {
  const lines = String(comment.body ?? "").replace(/\r/g, "").split("\n");
  const first = lines.findIndex((l) => l.trim() !== "");
  if (first < 0) return null;
  const h = lines[first].trim().match(HEADER);
  if (!h) return null;
  const facts = lines.slice(first + 1).find((l) => l.trim() !== "") ?? "";
  const assessed = facts.match(/Assessed at `([0-9a-f]{7,40})`/i);
  const findings = facts.match(/findings ((?:`[^`]+`(?:,\s*)?)+)/);
  return {
    assessor: h[1],
    round: Number(h[2]),
    followUp: h[3] ? Number(h[3]) : null,
    failed: Boolean(h[4]),
    commit: assessed ? assessed[1] : null,
    findings: findings ? [...findings[1].matchAll(/`([^`]+)`/g)].map((m) => m[1].trim()) : [],
    createdAt: comment.created_at,
    id: comment.id,
  };
}

/**
 * The findings rounds: Codex connector reviews that own at least one review
 * comment, each with the commit it reviewed.
 *
 * The reviewed commit comes from two places (KITT #351). The body's
 * `**Reviewed commit:**` line is the connector's own statement and stays
 * authoritative where present; GitHub's `commit_id` on the review must then
 * agree with it, since both name the reviewed commit and a disagreement
 * means the gate cannot tell which round the assessments answer. From
 * 2026-12-05 the connector posts findings reviews with no body line (first
 * seen on Overhype.me PR #1614, review 6198950184), and there `commit_id`
 * alone names the commit. A review with neither, or with the two in
 * disagreement, is returned as unrecognised, so a change of shape fails
 * loudly instead of opening a hole (plan, Risks).
 */
export function findingsRounds(reviews, reviewComments) {
  const owned = new Map();
  for (const c of reviewComments) {
    if (c.pull_request_review_id == null) continue;
    if (!owned.has(c.pull_request_review_id)) owned.set(c.pull_request_review_id, []);
    owned.get(c.pull_request_review_id).push(String(c.id));
  }
  const rounds = [];
  const unrecognised = [];
  for (const r of reviews) {
    if (!CONNECTOR.test(r.user?.login ?? "")) continue;
    const ids = owned.get(r.id);
    if (!ids || !ids.length) continue;
    const line = String(r.body ?? "").match(REVIEWED_COMMIT)?.[1] ?? null;
    const github = typeof r.commit_id === "string" && SHA.test(r.commit_id) ? r.commit_id : null;
    if (line && github && !sameCommit(line, github)) {
      unrecognised.push({ reviewId: r.id, submittedAt: r.submitted_at, reason: `its \`**Reviewed commit:**\` line names \`${line}\` but GitHub records it against \`${short(github)}\`; the line disagrees with GitHub, so the gate cannot tell which commit was reviewed` });
      continue;
    }
    const commit = line ?? github;
    if (!commit) {
      unrecognised.push({ reviewId: r.id, submittedAt: r.submitted_at, reason: "it has no `**Reviewed commit:**` line and no GitHub `commit_id` the gate can read" });
      continue;
    }
    rounds.push({ reviewId: r.id, commit, submittedAt: r.submitted_at, findings: ids.sort() });
  }
  rounds.sort((a, b) => t(a.submittedAt) - t(b.submittedAt));
  return { rounds, unrecognised };
}

/**
 * When an assessor's assessments of a round became complete: the creation
 * time of the comment that completed the cover of every finding id, or null.
 * Follow-ups add to the cover; they never replace it.
 */
export function satisfiedAt(round, assessor, assessments) {
  const need = new Set(round.findings);
  const usable = assessments
    .filter((a) => a.assessor === assessor && !a.failed && sameCommit(a.commit, round.commit) && t(a.createdAt) > t(round.submittedAt))
    .sort((a, b) => t(a.createdAt) - t(b.createdAt));
  for (const a of usable) {
    for (const id of a.findings) need.delete(id);
    if (!need.size) return a.createdAt;
  }
  return null;
}

/**
 * The decision. Pure: `facts` is what the I/O layer read.
 *
 *   facts = { trusted: login, body, labels: [name], comments: [{id, user:{login}, body, created_at}],
 *             reviews: [{id, user:{login}, body, submitted_at, commit_id}],
 *             reviewComments: [{id, pull_request_review_id}],
 *             pushes }   // undefined: not read yet; null: unavailable;
 *                        // { events: [{type, at, before, after}], from: iso }
 *
 * Returns { state, description, lines } or { need: "pushes", since: iso }.
 * Order (decision 2's note): waiver, then exemption, then rounds; so a waived
 * or exempt PR never needs the push history. Push history never changes the
 * state (amendment 1): it only adds notes.
 */
export function decide(facts) {
  // The lock first (KITT #370): no waiver and no review class opens it.
  if (facts.acceptance) {
    const acc = decideAcceptance(facts.acceptance, { body: facts.body, comments: facts.comments, exempt: exemptClass(facts.body) });
    const rest = decideReview(facts);
    if (rest.need) return rest;
    return combine(acc, rest);
  }
  return decideReview(facts);
}

/**
 * The lock's verdict and the review gate's, as one status: a failure in
 * either fails, a lock still waiting for evidence is pending, and a success
 * names the base lock it was decided against (close-out step 1 compares it
 * with `main`'s).
 */
function combine(acc, rest) {
  const lines = [...rest.lines, "", "**Acceptance lock**", ...acc.lines];
  let out;
  if (acc.state === "failure") out = result("failure", acc.description, lines);
  else if (rest.state === "failure") out = result("failure", rest.description, lines);
  else if (acc.state === "pending") out = result("pending", acc.description, lines);
  else {
    const kept = acc.notRun === null ? "" : ` · ${acc.notRun} changed test${acc.notRun === 1 ? "" : "s"} not run`;
    out = result(rest.state, `${rest.description}${kept} · lock ${acc.baseLock.slice(0, 7)}`, lines, true);
  }
  return { ...out, baseLock: acc.baseLock, resultLock: acc.resultLock };
}

function decideReview(all) {
  // No login to trust is a gate that cannot decide, never one that trusts everybody.
  if (!all.trusted) throw new Error("the trusted login is not known, so no assessment can be read");
  const facts = { ...all, comments: all.comments.filter((c) => sameLogin(c.user?.login, all.trusted)) };
  const waived = waiverReason(facts.labels, facts.comments);
  if (waived) return result("success", `waived — ${waived}`, [`Waived by the \`${WAIVER_LABEL}\` label: ${waived}`]);
  const cls = exemptClass(facts.body);
  if (cls) return result("success", `exempt: ${cls}`, [`Exempt: the PR body declares \`Review class: ${cls}\`.`]);
  const r = decideRounds(facts);
  // The label alone is not a waiver and changes no verdict (KITT #294 round 2):
  // it only adds a line to a failure saying why it did not apply.
  const ignored = all.comments.filter((c) => !facts.comments.includes(c) && (parseAssessment(c) || waiverReason([WAIVER_LABEL], [c]))).length;
  if (r.state === "failure" && ignored) r.lines.push(`- ${ignored} comment${ignored > 1 ? "s" : ""} shaped like an assessment or a waiver, not posted by \`${all.trusted}\`: ignored.`);
  if (r.state === "failure" && facts.labels.includes(WAIVER_LABEL)) {
    r.lines.unshift(`The \`${WAIVER_LABEL}\` label is present but no comment starting \`Review gate waived:\` gives a reason, so it does not apply.`);
  }
  return r;
}

function decideRounds(facts) {
  const { rounds, unrecognised } = findingsRounds(facts.reviews, facts.reviewComments);
  const lines = [];
  const problems = [];
  for (const u of unrecognised) {
    problems.push(`unrecognised findings review ${u.reviewId}`);
    lines.push(`- **Unrecognised findings review** ${u.reviewId} (${u.submittedAt}): a Codex review owning review comments, where ${u.reason}. The connector's shape has changed; the gate must be updated before this PR can pass.`);
  }
  if (!rounds.length) {
    if (problems.length) return result("failure", problems[0], lines);
    return result("success", "no findings rounds", ["No Codex review on this PR returned findings."]);
  }
  if (facts.pushes === undefined) return { need: "pushes", since: rounds[0].submittedAt };
  // Push history only feeds notes (amendment 1), so a missing or short
  // history is said and the verdict goes on without it.
  let moves = null;
  let pushNote = null;
  if (facts.pushes === null) {
    pushNote = "The head branch's push history could not be read, so push order was not checked (a note, not a failure).";
  } else if (t(facts.pushes.from) > t(rounds[0].submittedAt)) {
    pushNote = `The head branch's push history reaches back only to ${facts.pushes.from}, after the first findings review (${rounds[0].submittedAt}), so push order was not checked (a note, not a failure).`;
  } else {
    moves = facts.pushes.events.filter((e) => MOVES.has(e.type)).sort((a, b) => t(a.at) - t(b.at));
  }
  const assessments = facts.comments.map(parseAssessment).filter(Boolean);
  let early = 0;
  for (const r of rounds) {
    const label = `round at \`${short(r.commit)}\` (review ${r.reviewId}, ${r.submittedAt}, findings ${r.findings.map((f) => `\`${f}\``).join(", ")})`;
    const done = Object.fromEntries(ASSESSORS.map((a) => [a, satisfiedAt(r, a, assessments)]));
    const missing = ASSESSORS.filter((a) => !done[a]);
    const states = ASSESSORS.map((a) => `${a} ${done[a] ? `at ${done[a]}` : "missing"}`).join(", ");
    const notes = [];
    for (const m of (moves ?? []).filter((m) => t(m.at) > t(r.submittedAt))) {
      const late = ASSESSORS.filter((a) => !done[a] || t(done[a]) > t(m.at));
      if (late.length) {
        notes.push(`Note: push \`${short(m.after)}\` at ${m.at} preceded the ${late.join(" and ")} assessment${late.length > 1 ? "s" : ""} (noted, not failing; the builder discloses it in the round's \`review-action\` block)`);
      }
    }
    early += notes.length;
    if (!missing.length) {
      lines.push(`- **Satisfied:** ${label}: ${states}.`);
    } else {
      problems.push(`round at ${short(r.commit)}: ${missing.join(" and ")} missing`);
      lines.push(`- **Not satisfied:** ${label}: ${states}.`);
      lines.push(`  - ${missing.join(" and ")} missing.`);
      lines.push("  - **Recovery:** post the missing assessment (`review-proxy.mjs`); if the assessors genuinely cannot run, David's waiver.");
    }
    for (const n of notes) lines.push(`  - ${n}.`);
  }
  if (pushNote) lines.push(`- ${pushNote}`);
  if (!problems.length) {
    const base = `${rounds.length} findings round${rounds.length > 1 ? "s" : ""} assessed`;
    const tail = pushNote
      ? "; push order not checked"
      : early ? `; ${early} push${early > 1 ? "es" : ""} preceded ${early > 1 ? "their" : "its"} assessments (noted)` : " in order";
    return result("success", `${base}${tail}`, lines);
  }
  const more = problems.length > 1 ? ` (+${problems.length - 1} more)` : "";
  return result("failure", `${problems[0]}${more}`, lines);
}

function result(state, description, lines, keepTail = false) {
  // A commit status description is capped at 140 characters. A success's
  // trailing base lock is kept whole, with the count of tests it did not run:
  // close-out reads them.
  let d = description;
  if (d.length > 140) {
    const tail = keepTail ? d.match(/( · \d+ changed tests? not run)? · lock [0-9a-f]{7}$/)?.[0] ?? "" : "";
    d = `${d.slice(0, 139 - tail.length)}…${tail}`;
  }
  return { state, description: d, lines };
}

// ── I/O ─────────────────────────────────────────────────────────────────────

/**
 * A GitHub REST client over `fetch`, following `Link: rel="next"` to the end.
 * Any non-2xx throws, so a failed read can never be mistaken for an empty one.
 */
export function client({ token, fetchImpl = fetch, api = "https://api.github.com" }) {
  const headers = {
    authorization: `Bearer ${token}`,
    accept: "application/vnd.github+json",
    "x-github-api-version": "2022-11-28",
    "user-agent": "kitt-review-gate",
  };
  async function request(method, path, body, { accept = null, allow404 = false } = {}) {
    const h = accept ? { ...headers, accept } : headers;
    const res = await fetchImpl(path.startsWith("http") ? path : `${api}/${path}`, {
      method,
      headers: body ? { ...h, "content-type": "application/json" } : h,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (allow404 && res.status === 404) return null;
    if (!res.ok) throw new Error(`${method} ${path}: HTTP ${res.status}`);
    return res;
  }
  return {
    async get(path) {
      return (await request("GET", path)).json();
    },
    async all(path) {
      const out = [];
      let url = path;
      while (url) {
        const res = await request("GET", url);
        const page = await res.json();
        if (!Array.isArray(page)) throw new Error(`GET ${url}: expected an array`);
        out.push(...page);
        const link = res.headers.get("link") ?? "";
        const next = link.split(",").map((s) => s.match(/<([^>]+)>;\s*rel="next"/)).find(Boolean);
        url = next ? next[1] : null;
      }
      return out;
    },
    async post(path, body) {
      const res = await request("POST", path, body);
      // A workflow dispatch answers 204 with no body.
      return res.status === 204 ? null : res.json();
    },
    async patch(path, body) {
      return (await request("PATCH", path, body)).json();
    },
    /** A file's text at a ref, or null when it does not exist (404 only). */
    async text(path) {
      const res = await request("GET", path, undefined, { accept: "application/vnd.github.raw+json", allow404: true });
      return res === null ? null : res.text();
    },
    /** A JSON read where 404 means absent. */
    async maybe(path) {
      const res = await request("GET", path, undefined, { allow404: true });
      return res === null ? null : res.json();
    },
    /** A binary download (an artifact archive), redirects followed. */
    async bytes(url) {
      return Buffer.from(await (await request("GET", url)).arrayBuffer());
    },
  };
}

/** The head branch's moves, oldest event reached, from the activity API. */
export async function readPushes(gh, headRepo, headRef) {
  const ref = encodeURIComponent(`refs/heads/${headRef}`);
  const events = await gh.all(`repos/${headRepo}/activity?ref=${ref}&per_page=100`);
  if (!events.length) return null;
  const times = events.map((e) => e.timestamp).sort((a, b) => t(a) - t(b));
  return {
    from: times[0],
    events: events.map((e) => ({ type: e.activity_type, at: e.timestamp, before: e.before, after: e.after })),
  };
}

// ── The Shell's reads (KITT #370) ───────────────────────────────────────────

/**
 * The entries of a zip archive (an Actions artifact), stored or deflated.
 * Dependency-free, because the gate installs nothing.
 */
export function unzip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("not a zip archive");
  const count = buf.readUInt16LE(eocd + 10);
  let off = buf.readUInt32LE(eocd + 16);
  const out = [];
  for (let n = 0; n < count; n += 1) {
    if (buf.readUInt32LE(off) !== 0x02014b50) throw new Error("corrupt zip central directory");
    const method = buf.readUInt16LE(off + 10);
    const size = buf.readUInt32LE(off + 20);
    const nameLen = buf.readUInt16LE(off + 28);
    const extraLen = buf.readUInt16LE(off + 30);
    const commentLen = buf.readUInt16LE(off + 32);
    const local = buf.readUInt32LE(off + 42);
    const name = buf.toString("utf8", off + 46, off + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + size);
    if (method === 0) out.push({ name, data });
    else if (method === 8) out.push({ name, data: inflateRawSync(data) });
    else throw new Error(`zip entry ${name} uses compression method ${method}`);
    off += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

const enc = encodeURIComponent;
const contentsPath = (repo, p, ref) => `repos/${repo}/contents/${p.split("/").map(enc).join("/")}?ref=${enc(ref)}`;

/**
 * Loads what the lock reads of several revisions: each one's manifest
 * listing, every manifest at every revision, and every file any of them
 * names (plus `seed`), at every revision. Returns one map per source.
 * `sources` is [{ repo, ref }]; only the paths in `only[i]` are read at
 * source i when given (a PR head is read only where the PR changed it).
 */
export async function loadLockFiles(gh, sources, overlay, { seed = [], only = [] } = {}) {
  const maps = sources.map(() => ({}));
  const want = (i, p) => !only[i] || only[i].has(p);
  const listings = await Promise.all(sources.map(async ({ repo, ref }) => {
    const dir = await gh.maybe(contentsPath(repo, MANIFEST_DIR.replace(/\/$/, ""), ref));
    return (Array.isArray(dir) ? dir : []).filter((e) => e.type === "file" && /\.json$/.test(e.name)).map((e) => `${MANIFEST_DIR}${e.name}`);
  }));
  const manifests = [...new Set(listings.flat())].sort();
  const read = async (paths) => {
    await Promise.all(sources.flatMap(({ repo, ref }, i) =>
      paths.filter((p) => want(i, p) && !(p in maps[i])).map(async (p) => {
        maps[i][p] = await gh.text(contentsPath(repo, p, ref));
      })));
  };
  await read(manifests);
  const named = new Set(seed.filter(Boolean));
  if (overlay.fixture) named.add(overlay.fixture);
  for (const m of maps) for (const p of namedIn(m)) named.add(p);
  await read([...named]);
  return maps;
}

/** Every spec, helper and plan the manifests in a map of files name. */
function namedIn(files) {
  const named = new Set();
  for (const [p, text] of Object.entries(files)) {
    if (text === null || !p.startsWith(MANIFEST_DIR)) continue;
    const { manifest } = parseManifest(p, text);
    if (!manifest) continue;
    for (const it of Object.values(manifest.items ?? {})) for (const x of it?.tests ?? []) if (x?.file) named.add(x.file);
    for (const h of manifest.helpers ?? []) named.add(h);
    if (manifest.plan) named.add(manifest.plan);
  }
  return named;
}

/**
 * The head's acceptance evidence: the newest run of the overlay's evidence
 * workflow for this exact head, and its results artifact. Pending while that
 * run is outstanding (a `workflow_run` completion re-runs the gate).
 */
export async function readEvidence(gh, repo, head, overlay) {
  const runs = (await gh.get(`repos/${repo}/actions/runs?head_sha=${head}&event=pull_request&per_page=100`)).workflow_runs ?? [];
  const mine = runs.filter((r) => r.name === overlay.workflow && r.head_sha === head);
  if (!mine.length) return { status: "pending" };
  return readRun(gh, repo, mine.sort(newestFirst)[0], overlay);
}

const newestFirst = (a, b) => t(b.created_at) - t(a.created_at) || b.id - a.id;

/** One run's outcome and its reports. */
export async function readRun(gh, repo, run, overlay) {
  if (run.status !== "completed") return { status: "pending", runId: run.id };
  const ev = { status: "completed", conclusion: run.conclusion, runId: run.id, attempt: run.run_attempt ?? 1, reports: [] };
  if (run.conclusion !== "success") return ev;
  const arts = ((await gh.get(`repos/${repo}/actions/runs/${run.id}/artifacts?name=${enc(overlay.artifact)}&per_page=100`)).artifacts ?? [])
    .filter((a) => a.name === overlay.artifact && !a.expired)
    .sort((a, b) => t(b.created_at) - t(a.created_at));
  if (!arts.length) return ev;
  const entries = unzip(await gh.bytes(arts[0].archive_download_url));
  ev.reports = entries.filter((e) => /\.json$/.test(e.name)).map((e) => {
    try {
      return JSON.parse(e.data.toString("utf8"));
    } catch {
      throw new Error(`acceptance artifact entry ${e.name} is not JSON`);
    }
  });
  return ev;
}

/** The merge commit GitHub built for a run, as every one of its reports names it; null unless they all agree. */
export function testedCommit(reports) {
  const named = new Set((reports ?? []).map((r) => r?.config?.metadata?.ci?.commitHash ?? null));
  const [only] = named;
  return named.size === 1 && SHA.test(only ?? "") ? only : null;
}

/**
 * What an older run tested, for `keptEvidence`: the base it merged onto, that
 * base with the PR's changes laid over it, and every path the base changed
 * since. `base` and `result` are the current revisions' files, by path; a
 * path this adds is loaded into both. Anything that cannot be established is
 * `{ why }`, and the ordinary rule applies.
 */
export async function readTested(gh, repo, { reports, head, headRepo, baseSha, changed, base, result, overlay }) {
  try {
    const merge = testedCommit(reports);
    if (!merge) return { why: "the reports do not name one merge commit they tested" };
    const parents = ((await gh.maybe(`repos/${repo}/git/commits/${merge}`))?.parents ?? []).map((p) => p.sha);
    if (parents[1] !== head) return { why: `the run tested ${short(merge)}, which is not a merge of this head` };
    const [then] = parents;
    const cmp = await gh.get(`repos/${repo}/compare/${then}...${baseSha}`);
    const drift = new Set((cmp.files ?? []).flatMap((f) => [f.filename, f.previous_filename].filter(Boolean)));
    const complete = cmp.status === "ahead" && Array.isArray(cmp.files) && cmp.files.length < 300;
    // An incomplete list cannot say which files are unchanged, so nothing is rebuilt from it.
    if (!complete) return { why: `the base's changes since ${short(then)} cannot be listed whole` };
    const was = {};
    const load = async (paths) => {
      await Promise.all(paths.map(async (p) => {
        if (!(p in base)) base[p] = await gh.text(contentsPath(repo, p, baseSha));
        if (!(p in result)) result[p] = changed.has(p) ? await gh.text(contentsPath(headRepo, p, head)) : base[p];
        if (!(p in was)) was[p] = drift.has(p) ? await gh.text(contentsPath(repo, p, then)) : base[p];
      }));
    };
    const testedOverlay = parseOverlay(await gh.text(contentsPath(repo, OVERLAY_PATH, then)));
    await load([...new Set([...Object.keys(base), ...Object.keys(result), ...[...drift].filter((p) => p.startsWith(MANIFEST_DIR)), testedOverlay.fixture ?? overlay.fixture])]);
    await load([...namedIn(was)]);
    const wasResult = Object.fromEntries(Object.keys(was).map((p) => [p, changed.has(p) ? result[p] : was[p]]));
    return { overlay: testedOverlay, base: treeOf(was, { complete: false }), result: treeOf(wasResult, { complete: false }), drift: [...drift].sort() };
  } catch (e) {
    return { why: `what the run tested could not be read (${e.message}); re-running the gate tries again` };
  }
}

/**
 * The lock's facts for one PR, or null where the base's overlay does not
 * enable it. The result tree is the current base with every path the PR
 * changed (since the merge base) at the head's content: what merging would
 * produce where nothing conflicts.
 */
export async function readAcceptance(gh, repo, pull, baseSha, trusted) {
  const overlay = parseOverlay(await gh.text(contentsPath(repo, OVERLAY_PATH, baseSha)));
  if (!overlay.enabled) return null;
  const files = await gh.all(`repos/${repo}/pulls/${pull.number}/files?per_page=100`);
  if (typeof pull.changed_files === "number" && files.length !== pull.changed_files) {
    throw new Error(`the PR changes ${pull.changed_files} files but the API listed ${files.length}; the lock cannot see every change`);
  }
  const changed = new Set();
  for (const f of files) {
    changed.add(f.filename);
    if (f.previous_filename) changed.add(f.previous_filename);
  }
  const headRepo = pull.head.repo?.full_name ?? repo;
  const oracle = parseOracle(pull.body ?? "");
  const [base, head] = await loadLockFiles(gh, [{ repo, ref: baseSha }, { repo: headRepo, ref: pull.head.sha }], overlay, {
    seed: [oracle?.kind === "plan" ? oracle.plan : null],
    only: [null, changed],
  });
  const result = {};
  for (const p of new Set([...Object.keys(base), ...Object.keys(head)])) {
    if (changed.has(p)) result[p] = p in head ? head[p] : await gh.text(contentsPath(headRepo, p, pull.head.sha));
    else result[p] = p in base ? base[p] : await gh.text(contentsPath(repo, p, baseSha));
  }
  for (const p of Object.keys(result)) if (!(p in base)) base[p] = await gh.text(contentsPath(repo, p, baseSha));
  const facts = {
    overlay,
    owner: trusted,
    head: pull.head.sha,
    base: treeOf(base, { complete: false }),
    result: treeOf(result, { complete: false }),
    changed: [...changed].sort(),
    evidence: overlay.release ? null : await readEvidence(gh, repo, pull.head.sha, overlay),
  };
  if (!overlay.release && overlay.drift && namesOlderLock(facts.evidence, lockHash(facts.result, overlay))) {
    facts.tested = await readTested(gh, repo, { reports: facts.evidence.reports, head: pull.head.sha, headRepo, baseSha, changed, base, result, overlay });
  }
  return facts;
}

const baseTip = async (gh, repo, ref) => (await gh.get(`repos/${repo}/git/ref/heads/${ref.split("/").map(enc).join("/")}`)).object.sha;

/**
 * One evaluation of one PR. `pending` is posted on the head first, so a run
 * that fails after it withdraws an earlier success; the result is posted only
 * if the head has not moved meanwhile (the newer push's own run posts). If
 * the base moved during the evaluation it is repeated against the new base,
 * at most three times, and otherwise left pending (the push to the base
 * re-evaluates every open PR when the lock changed).
 * Returns what was posted, for the job summary and the tests.
 */
export async function evaluate({ gh, repo, pr, targetUrl = undefined, log = () => {}, io = undefined }) {
  const first = await gh.get(`repos/${repo}/pulls/${pr}`);
  const head = first.head.sha;
  const status = (state, description) =>
    gh.post(`repos/${repo}/statuses/${head}`, { state, context: CONTEXT, description, target_url: targetUrl });
  await status("pending", "evaluating");
  let out;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    let pull = first;
    let base = null;
    try {
      if (attempt > 1) pull = await gh.get(`repos/${repo}/pulls/${pr}`);
      base = first.base?.ref ? await baseTip(gh, repo, first.base.ref) : null;
      const trusted = trustedLogin(pull.base?.repo?.owner?.login ?? repo.split("/")[0], io);
      const [comments, reviews, reviewComments, acceptance] = await Promise.all([
        gh.all(`repos/${repo}/issues/${pr}/comments?per_page=100`),
        gh.all(`repos/${repo}/pulls/${pr}/reviews?per_page=100`),
        gh.all(`repos/${repo}/pulls/${pr}/comments?per_page=100`),
        base ? readAcceptance(gh, repo, { ...pull, number: pr }, base, trusted) : null,
      ]);
      const facts = { trusted, body: pull.body ?? "", labels: (pull.labels ?? []).map((l) => l.name), comments, reviews, reviewComments, acceptance };
      out = decide(facts);
      if (out.need === "pushes") {
        let pushes;
        try {
          pushes = await readPushes(gh, pull.head.repo?.full_name ?? repo, pull.head.ref);
        } catch (e) {
          log(`push history: ${e.message}`);
          pushes = null;
        }
        out = decide({ ...facts, pushes });
      }
    } catch (e) {
      out = result("error", "evaluation failed; re-run the gate", [`Evaluation failed: ${e.message}`]);
    }
    const now = await gh.get(`repos/${repo}/pulls/${pr}`);
    if (now.head.sha !== head) {
      log(`head moved ${short(head)} -> ${short(now.head.sha)}; not posting`);
      return { posted: null, head, out };
    }
    const baseNow = base ? await baseTip(gh, repo, first.base.ref) : null;
    if (base && baseNow !== base) {
      log(`base moved ${short(base)} -> ${short(baseNow)} during the evaluation; evaluating again`);
      continue;
    }
    await status(out.state, out.description);
    return { posted: out.state, head, out };
  }
  log("the base kept moving; left pending for the push's re-evaluation");
  return { posted: "pending", head, out };
}

/**
 * On every push to the default branch: if the lock changed, or the overlay
 * withdrew `Lock drift: disjoint` or `Evidence due: release`, set every open PR's
 * status pending and re-run the gate for each in its own concurrency
 * group (a workflow dispatch); then audit the merged commit's changes to its
 * parent's locked set, opening one issue for a change that is neither a
 * strengthening move nor agreed by both assessors on its PR (Q4: 1).
 */
export async function watchMain({ gh, repo, event, targetUrl = undefined, log = () => {}, io = undefined }) {
  const branch = event.repository?.default_branch;
  if (!branch || event.ref !== `refs/heads/${branch}` || !event.after || /^0+$/.test(event.after)) {
    log("not a push to the default branch; nothing to watch");
    return { fanned: [], issue: null };
  }
  const sha = event.after;
  const commit = await gh.get(`repos/${repo}/commits/${sha}`);
  const parent = commit.parents?.[0]?.sha;
  const overlay = parseOverlay(await gh.text(contentsPath(repo, OVERLAY_PATH, sha)));
  if (!overlay.enabled || !parent) {
    log(overlay.enabled ? "no parent commit; nothing to audit" : "the acceptance lock is not enabled here");
    return { fanned: [], issue: null };
  }
  const [p, c] = await loadLockFiles(gh, [{ repo, ref: parent }, { repo, ref: sha }], overlay);
  const audit = auditMerge(treeOf(p, { complete: false }), treeOf(c, { complete: false }), overlay);
  const fanned = [];
  // A success may rest on kept results, or on owing none, so withdrawing
  // either rule re-decides it.
  const was = parseOverlay(await gh.text(contentsPath(repo, OVERLAY_PATH, parent)));
  const ruleOff = (!overlay.drift && Boolean(was.drift)) || (!overlay.release && Boolean(was.release));
  if (audit.lockBefore !== audit.lockAfter || ruleOff) {
    const open = await gh.all(`repos/${repo}/pulls?state=open&base=${enc(branch)}&per_page=100`);
    // Pending first, for every PR, before any re-evaluation: a success
    // decided against the old lock stops standing at once.
    for (const pr of open) {
      await gh.post(`repos/${repo}/statuses/${pr.head.sha}`, { state: "pending", context: CONTEXT, description: `${ruleOff ? "lock rule" : "lock"} changed on ${branch} (${short(audit.lockAfter)}); re-evaluating`, target_url: targetUrl });
    }
    for (const pr of open) {
      await gh.post(`repos/${repo}/actions/workflows/review-gate.yml/dispatches`, { ref: branch, inputs: { pr: String(pr.number) } });
      fanned.push(pr.number);
    }
    log(`lock ${short(audit.lockBefore)} -> ${short(audit.lockAfter)}: re-evaluating ${fanned.length} open PR(s)`);
  }
  if (!audit.needs.length) return { fanned, issue: null, audit };
  const prs = (await gh.get(`repos/${repo}/commits/${sha}/pulls`)) ?? [];
  const merged = prs.find((x) => x.merge_commit_sha === sha) ?? prs.find((x) => x.merged_at) ?? null;
  let verdict = { ok: false, missing: ["no pull request carries this commit"], lines: [] };
  if (merged) {
    const comments = await gh.all(`repos/${repo}/issues/${merged.number}/comments?per_page=100`);
    verdict = amendmentVerdict(comments, { owner: trustedLogin(event.repository.owner?.login ?? repo.split("/")[0], io), head: merged.head.sha, diffHash: audit.diffHash });
  }
  if (verdict.ok) {
    log("locked changes merged with both assessors' agreement");
    return { fanned, issue: null, audit };
  }
  const title = `Acceptance lock: unauthorised change in ${short(sha)}${merged ? ` (PR #${merged.number})` : ""}`;
  const existing = await gh.all(`repos/${repo}/issues?state=all&labels=${enc(AUDIT_LABEL)}&per_page=100`);
  if (existing.some((i) => String(i.title).includes(short(sha)))) {
    log("the audit issue for this commit already exists");
    return { fanned, issue: null, audit };
  }
  try {
    await gh.post(`repos/${repo}/labels`, { name: AUDIT_LABEL, color: "b60205", description: "A merged change to a locked acceptance test lacked both assessors' agreement" });
  } catch {
    // Already exists (422); the issue's own POST fails loudly on anything else.
  }
  const body = [
    `Commit ${sha}${merged ? `, merged by PR #${merged.number}` : ""}, changed locked acceptance files without both assessors' agreement on that PR.`,
    "",
    ...audit.needs.map((n) => `- \`${n.path}\`: ${n.why.join("; ")}`),
    "",
    `Locked diff \`${audit.diffHash}\`; ${verdict.missing.join(", ")}.`,
    "",
    "The fix goes through the normal path: a revert, or an amendment both assessors agree to (`review-proxy.mjs --acceptance-amendment`).",
  ].join("\n");
  const issue = await gh.post(`repos/${repo}/issues`, { title, body, labels: [AUDIT_LABEL] });
  log(`opened ${title}`);
  return { fanned, issue, audit };
}

// The runs that hold every locked test under `Evidence due: release`.
const FULL_RUN_EVENTS = new Set(["schedule", "workflow_dispatch"]);

// The newest failing run an open issue answers for, in its body.
const MAIN_MARK = /<!-- acceptance-main: run (\d+) attempt (\d+) -->/;

/**
 * The proof that a default-branch run with no reports reused a pull request's:
 * a successful run of the PR merged as this commit, whose reports name a merge
 * commit with exactly this commit's git tree. Returns its evidence, or null.
 */
export async function reusedEvidence(gh, repo, sha, overlay) {
  const merged = ((await gh.get(`repos/${repo}/commits/${sha}/pulls`)) ?? []).find((x) => x.merge_commit_sha === sha);
  if (!merged) return null;
  const tree = (await gh.get(`repos/${repo}/git/commits/${sha}`)).tree?.sha;
  const runs = ((await gh.get(`repos/${repo}/actions/runs?head_sha=${merged.head.sha}&event=pull_request&per_page=100`)).workflow_runs ?? [])
    .filter((r) => r.name === overlay.workflow && r.head_sha === merged.head.sha && r.status === "completed" && r.conclusion === "success");
  for (const run of runs.sort(newestFirst).slice(0, 5)) {
    const evidence = await readRun(gh, repo, run, overlay);
    const commit = testedCommit(evidence.reports);
    if (commit && tree && (await gh.maybe(`repos/${repo}/git/commits/${commit}`))?.tree?.sha === tree) return evidence;
  }
  return null;
}

/**
 * When the evidence workflow completes for a push to the default branch, and
 * the overlay there declares `Lock drift: disjoint`, or for a scheduled or
 * requested run there under `Evidence due: release`: judge the run against
 * that commit's own lock, as a PR's is judged. A PR may merge without having
 * run an unrelated changed test, so this is where that test is first held to.
 * A problem opens one issue, or updates the open one; only a later run (or a
 * later attempt of the same run) that reconciles closes it.
 */
export async function reconcileMain({ gh, repo, event, log = () => {} }) {
  const run = event.workflow_run;
  const branch = event.repository?.default_branch;
  if (!(run?.event === "push" || FULL_RUN_EVENTS.has(run?.event)) || !branch || run.head_branch !== branch || (run.head_repository && run.head_repository.full_name !== repo)) {
    log("not a default-branch run; nothing to reconcile");
    return { state: null };
  }
  const sha = run.head_sha;
  const overlay = parseOverlay(await gh.text(contentsPath(repo, OVERLAY_PATH, sha)));
  // Under `Evidence due: release` a push runs no locked test; the scheduled and
  // requested runs do. Otherwise every push does, and no other run counts.
  const due = overlay.release ? FULL_RUN_EVENTS.has(run.event) : overlay.drift && run.event === "push";
  if (!overlay.enabled || !due || run.name !== overlay.workflow) {
    log("the overlay does not make this run answer for the locked tests; nothing to reconcile");
    return { state: null };
  }
  const attempt = run.run_attempt ?? 1;
  if (run.conclusion === "cancelled" && !overlay.release) {
    const later = ((await gh.get(`repos/${repo}/actions/runs?branch=${enc(branch)}&event=push&per_page=100`)).workflow_runs ?? [])
      .find((r) => r.name === overlay.workflow && r.head_sha !== sha && t(r.created_at) > t(run.created_at));
    if (later) {
      log(`cancelled, and replaced by run ${later.id} on ${short(later.head_sha)}, which answers for both`);
      return { state: null, replacedBy: later.id };
    }
  }
  let out;
  let from = "its own run";
  try {
    const [files] = await loadLockFiles(gh, [{ repo, ref: sha }], overlay);
    let evidence = await readRun(gh, repo, { ...run, status: "completed" }, overlay);
    // A complete run answers with its own reports or fails: only a push, which
    // may have skipped the suites, can stand on a pull request's.
    if (!overlay.release && evidence.conclusion === "success" && !evidence.reports.length) {
      const reused = await reusedEvidence(gh, repo, sha, overlay);
      if (reused) {
        evidence = reused;
        from = `run ${reused.runId}, a pull request's on the identical tree`;
      }
    }
    out = reconcileCommit(treeOf(files, { complete: false }), evidence, overlay);
    if (out.state !== "success" && !out.problems.length) out = { state: "failure", problems: ["the run has no result to judge"], lines: [] };
  } catch (e) {
    out = { state: "failure", problems: [`the run's evidence could not be read: ${e.message}`], lines: [] };
  }
  const open = (await gh.all(`repos/${repo}/issues?state=open&labels=${enc(MAIN_LABEL)}&per_page=100`)).filter((i) => !i.pull_request);
  const link = `[run ${run.id}](${run.html_url ?? `https://github.com/${repo}/actions/runs/${run.id}`}), attempt ${attempt}, on ${sha}`;
  if (out.state === "success") {
    const closed = [];
    for (const i of open) {
      const m = String(i.body ?? "").match(MAIN_MARK);
      const newer = !m || run.id > Number(m[1]) || (run.id === Number(m[1]) && attempt > Number(m[2]));
      if (!newer) continue;
      await gh.post(`repos/${repo}/issues/${i.number}/comments`, { body: `Every locked test is accounted for again: ${link}.` });
      await gh.patch(`repos/${repo}/issues/${i.number}`, { state: "closed", state_reason: "completed" });
      closed.push(i.number);
    }
    log(`the lock holds on ${short(sha)} (${from})`);
    return { state: "success", from, closed };
  }
  const shown = out.problems.slice(0, 40);
  const body = [
    `The locked acceptance tests do not hold on the default branch: ${link}.`,
    "",
    ...shown.map((p) => `- ${p}`),
    ...(out.problems.length > shown.length ? [`- and ${out.problems.length - shown.length} more`] : []),
    "",
    "A pull request can merge before every locked test has run on it (*Evidence due* and *Lock drift*, `planning-contract.md` section 9), so a break is first seen here. No release goes out until it is fixed forward or reverted. A later run on this branch that accounts for every locked test closes this issue; nothing else does.",
    "",
    `<!-- acceptance-main: run ${run.id} attempt ${attempt} -->`,
  ].join("\n");
  if (open.length) {
    const [i] = open;
    const m = String(i.body ?? "").match(MAIN_MARK);
    await gh.post(`repos/${repo}/issues/${i.number}/comments`, { body: body.replace(MAIN_MARK, "").trim() });
    if (!m || run.id > Number(m[1]) || (run.id === Number(m[1]) && attempt > Number(m[2]))) await gh.patch(`repos/${repo}/issues/${i.number}`, { body });
    log(`added to issue #${i.number}`);
    return { state: "failure", problems: out.problems, issue: i };
  }
  try {
    await gh.post(`repos/${repo}/labels`, { name: MAIN_LABEL, color: "b60205", description: "The default branch's own run does not account for every locked acceptance test" });
  } catch {
    // Already exists (422); the issue's own POST fails loudly on anything else.
  }
  const issue = await gh.post(`repos/${repo}/issues`, { title: "Locked acceptance tests do not hold on the default branch", body, labels: [MAIN_LABEL] });
  log(`opened issue #${issue.number}`);
  return { state: "failure", problems: out.problems, issue };
}

/** The PR number this event concerns, or null when it concerns none. */
export function prNumber(eventName, event) {
  if (event.pull_request?.number) return event.pull_request.number;
  if (eventName === "issue_comment") return event.issue?.pull_request ? event.issue.number : null;
  if (eventName === "workflow_run") return event.workflow_run?.pull_requests?.[0]?.number ?? null;
  if (eventName === "workflow_dispatch") {
    const n = Number(event.inputs?.pr);
    return Number.isInteger(n) && n > 0 ? n : null;
  }
  return null;
}

/**
 * What an event asks for: `watch` the default branch, `reconcile` a completed
 * run on it with the lock, or evaluate a pull request. A manual run of the gate
 * itself is a pull request's; a manual run of Build arrives as `workflow_run`.
 */
export function route(name, event) {
  if (name === "push") return "watch";
  const ran = name === "workflow_run" ? event.workflow_run?.event : null;
  return ran === "push" || FULL_RUN_EVENTS.has(ran) ? "reconcile" : "pull-request";
}

async function main() {
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
  const repo = process.env.GITHUB_REPOSITORY;
  const gh = client({ token: process.env.GITHUB_TOKEN });
  const targetUrl = `${process.env.GITHUB_SERVER_URL}/${repo}/actions/runs/${process.env.GITHUB_RUN_ID}`;
  const summarise = (text) => {
    console.log(text);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
  };
  const todo = route(process.env.GITHUB_EVENT_NAME, event);
  if (todo === "watch") {
    const w = await watchMain({ gh, repo, event, targetUrl, log: console.log });
    summarise([`## Review gate — push to \`${short(event.after ?? "")}\``, "", `Re-evaluating: ${w.fanned.length ? w.fanned.map((n) => `#${n}`).join(", ") : "none"}.`, w.issue ? `Opened issue #${w.issue.number}.` : "No audit issue."].join("\n"));
    return;
  }
  if (todo === "reconcile") {
    const m = await reconcileMain({ gh, repo, event, log: console.log });
    summarise([`## Acceptance lock — \`${short(event.workflow_run.head_sha ?? "")}\` on the default branch`, "", m.state === null ? "Nothing to reconcile." : m.state === "success" ? `Every locked test is accounted for (${m.from}).` : `Issue #${m.issue.number}:\n${m.problems.map((p) => `- ${p}`).join("\n")}`].join("\n"));
    return;
  }
  const pr = prNumber(process.env.GITHUB_EVENT_NAME, event);
  if (!pr) {
    console.log("Not a pull request event; nothing to evaluate.");
    return;
  }
  const r = await evaluate({ gh, repo, pr, targetUrl, log: console.log });
  summarise([
    `## Review gate — PR #${pr} at \`${short(r.head)}\``,
    "",
    r.posted ? `**${r.posted}** — ${r.out.description}` : `Not posted: the head moved during evaluation.`,
    "",
    ...r.out.lines,
  ].join("\n"));
  if (r.posted === "error") process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    // Before `pending` was posted: the previous status stands (approval item 3);
    // the run fails loudly so the failure is visible on the Actions tab.
    console.error(`review-gate: ${e.message}`);
    process.exitCode = 1;
  });
}
