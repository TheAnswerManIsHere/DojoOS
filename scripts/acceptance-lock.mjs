#!/usr/bin/env node
// SYNCED FROM KITT — do not edit in a consumer repo. Local edits are overwritten by the next sync and their reasoning is lost; change KITT instead.
/**
 * The Shell (KITT #370, change 1): locked acceptance tests. Named for KITT's
 * molecular bonded shell, the armour that keeps what is inside intact.
 * Plainly: the acceptance lock.
 *
 * Each production-phase feature's approved plan items (PI-n, MNC-n) become
 * user-driving tests, admitted in an acceptance PR before the build and
 * listed in a manifest, `.agents/acceptance/<feature>.json`. From then on the
 * manifest, its spec files and helpers, and the repository's acceptance
 * fixture are LOCKED: a change to them is either a strengthening move
 * (pending → required, builtThrough k → k+1, an addition) or an amendment
 * both assessors agree to (David's Q2, 2026-12-18).
 *
 * This module is the decision. It is pure apart from the CLI at the bottom,
 * and has three callers that must never disagree, which is why they share it:
 *   - `review-gate.mjs`, which enforces it in the required `Review gate`
 *     status, from the default branch (`decideAcceptance`, `auditMerge`);
 *   - `review-proxy.mjs --acceptance-amendment`, which hashes the locked diff
 *     the assessors are asked about (`lockedChanges`, `lockedDiffHash`);
 *   - close-out step 1, which compares the base lock a success names with
 *     `main`'s current lock (`node scripts/acceptance-lock.mjs hash`).
 *
 * TRUST MODEL: the review gate's (`review-gate.mjs` header). It catches the
 * builder's mistakes and outsiders' interference, not deliberate bypass.
 *
 * The plan: `docs/plans/PLAN_LOCKED_ACCEPTANCE.md` in KITT. The rule:
 * `docs/ai-context/planning-contract.md`, *Locked acceptance tests*.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export const MANIFEST_DIR = ".agents/acceptance/";
export const OVERLAY_PATH = "docs/ai-context/overlay-declarations.md";
export const LOCK_ANNOTATION = "acceptance-lock";
export const AUDIT_LABEL = "acceptance-lock: unauthorised change";
export const MAIN_LABEL = "acceptance-lock: default branch";
export const AMENDERS = ["Astra", "Fable"];
const HEX64 = /^[0-9a-f]{64}$/;
// "## Astra — acceptance amendment" and its failed form.
const AMEND_HEADER = /^##\s+(Astra|Fable)\s+—\s+acceptance amendment(:\s*\*\*dispatch failed\*\*)?\s*$/;

export const sha256 = (s) => createHash("sha256").update(s).digest("hex");
const short = (s) => String(s).slice(0, 7);
const t = (iso) => Date.parse(iso);

/** Two abbreviations name the same commit when one prefixes the other, over ≥ 7 characters. */
function sameCommit(a, b) {
  if (!a || !b) return false;
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  const n = Math.min(x.length, y.length);
  return n >= 7 && x.slice(0, n) === y.slice(0, n);
}

// ── trees ────────────────────────────────────────────────────────────────────

/**
 * A tree is what the decision reads of one revision: `read(path)` gives the
 * text or null when absent, `list(prefix)` the paths under a prefix. The
 * gate builds one from API reads, the CLI from git, the tests from an object.
 * A path the builder did not load throws, so a missing prefetch can never
 * read as an absent file.
 */
export function treeOf(files, { complete = true } = {}) {
  return {
    read(p) {
      if (Object.prototype.hasOwnProperty.call(files, p)) return files[p];
      if (complete) return null;
      throw new Error(`acceptance-lock: ${p} was not loaded`);
    },
    list(prefix) {
      return Object.keys(files).filter((p) => p.startsWith(prefix) && files[p] !== null).sort();
    },
  };
}

// ── declarations ─────────────────────────────────────────────────────────────

const ticks = (s) => [...String(s).matchAll(/`([^`]+)`/g)].map((m) => m[1].trim());

/**
 * The overlay's *Acceptance lock* section. Absent, or any value but
 * `enabled`, is off: the lock then decides nothing in this repository.
 */
export function parseOverlay(md) {
  const text = String(md ?? "").replace(/\r/g, "");
  const m = text.match(/^##[ \t]+Acceptance lock[ \t]*\n([\s\S]*?)(?=^##[ \t]|(?![\s\S]))/m);
  if (!m) return { enabled: false };
  const get = (key) => {
    const line = m[1].split("\n").find((l) => new RegExp(`^[\\s*-]*\\**${key}:?\\**:?`, "i").test(l));
    return line ? line.replace(new RegExp(`^[\\s*-]*\\**${key}:?\\**:?`, "i"), "").trim() : null;
  };
  const enabled = /^\**\s*enabled\b/i.test(get("Acceptance lock") ?? "");
  if (!enabled) return { enabled: false };
  const out = {
    enabled: true,
    productPaths: ticks(get("Product paths") ?? ""),
    fixture: ticks(get("Acceptance fixture") ?? "")[0] ?? null,
    workflow: ticks(get("Evidence workflow") ?? "")[0] ?? null,
    artifact: ticks(get("Evidence artifact") ?? "")[0] ?? null,
    // Optional (PR #372 round 1, Codex 4985392762; both assessors): the
    // paths that decide how the acceptance tests run (workflows, lane
    // selectors, runner configuration). A PR touching one owes complete,
    // current evidence and nothing of delivery. Absent means no such paths.
    executionPaths: ticks(get("Execution paths") ?? ""),
    // Optional (KITT, PLAN_LOCK_DRIFT.md): `disjoint` keeps a PR's evidence
    // across a locked change on the base that touches nothing the PR does.
    // Safe only where every locked test runs on every push to the default
    // branch; any other value is off.
    drift: /^\W*disjoint\b/i.test(get("Lock drift") ?? ""),
    // Optional (David, 2026-12-25): `release` means a PR owes no results. The
    // locked tests run whole on the default branch, on a schedule or when
    // asked, and a release needs a green run of its commit. What a PR may
    // change in the lock, and what it delivers, is judged as ever.
    release: /^\W*release\b/i.test(get("Evidence due") ?? ""),
  };
  const missing = ["productPaths", "fixture", "workflow", "artifact"].filter((k) => (Array.isArray(out[k]) ? !out[k].length : !out[k]));
  out.problems = missing.map((k) => `the overlay's *Acceptance lock* section declares no ${{ productPaths: "Product paths", fixture: "Acceptance fixture", workflow: "Evidence workflow", artifact: "Evidence artifact" }[k]}`);
  return out;
}

/** A glob (`**`, `*`, `?`) as an anchored RegExp over repository paths. */
export function globToRegExp(glob) {
  let re = "";
  for (let i = 0; i < glob.length; i += 1) {
    const c = glob[i];
    if (c === "*") {
      if (glob[i + 1] === "*") {
        i += 1;
        if (glob[i + 1] === "/") {
          i += 1;
          re += "(?:.*/)?";
        } else re += ".*";
      } else re += "[^/]*";
    } else if (c === "?") re += "[^/]";
    else re += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${re}$`);
}

/**
 * A plan's numbered items, from its *Product Intent* and *Must Not Change*
 * sections only: `- PI-1 [increment 1]: …`. `lockRequired` is the
 * `Acceptance lock: required` header every plan written under the new
 * `PLANS.md` template carries; a plan without it predates the lock.
 */
export function parsePlan(md) {
  const text = String(md ?? "").replace(/\r/g, "");
  const lockRequired = /^[ \t]*\**Acceptance lock:\**[ \t]*required\b/im.test(text);
  const items = [];
  const problems = [];
  let section = null;
  for (const line of text.split("\n")) {
    const h = line.match(/^##[ \t]+(.+?)\s*$/);
    if (h) {
      section = /^Product Intent$/i.test(h[1]) || /^Must Not Change$/i.test(h[1]) ? h[1] : null;
      continue;
    }
    if (!section) continue;
    const m = line.match(/^\s*[-*]\s*\**((?:PI|MNC)-\d+)\**\s*(?:\[\s*increment\s+(\d+)\s*\])?\s*:/i);
    if (!m) continue;
    const id = m[1].toUpperCase();
    if (items.some((i) => i.id === id)) problems.push(`the plan lists ${id} twice`);
    items.push({ id, increment: m[2] ? Number(m[2]) : null });
  }
  return { lockRequired, items, problems };
}

/**
 * A manifest, validated. Shape:
 *   { feature, plan | private, digests: [sha256…], builtThrough, helpers: [path],
 *     items: { "PI-1": { increment, state: "pending"|"required", tests: [{file, title}] } } }
 * Returns { manifest, problems }; a manifest with problems is still returned
 * when it parsed, so a reader can name what it holds.
 */
export function parseManifest(path, text) {
  const problems = [];
  let m;
  try {
    m = JSON.parse(text);
  } catch (e) {
    return { manifest: null, problems: [`${path} is not valid JSON (${e.message})`] };
  }
  if (!m || typeof m !== "object" || Array.isArray(m)) return { manifest: null, problems: [`${path} is not a JSON object`] };
  const stem = path.slice(MANIFEST_DIR.length).replace(/\.json$/, "");
  if (m.feature !== stem) problems.push(`${path} names feature \`${m.feature}\`, not \`${stem}\``);
  if (Boolean(m.plan) === Boolean(m.private)) problems.push(`${path} must name exactly one of \`plan\` (a path) and \`private\` (a private-path plan's file name)`);
  if (!Array.isArray(m.digests) || !m.digests.length || !m.digests.every((d) => HEX64.test(String(d)))) problems.push(`${path} needs \`digests\`: the sha256 of each admitted plan revision`);
  if (!Number.isInteger(m.builtThrough) || m.builtThrough < 0) problems.push(`${path} needs \`builtThrough\`, the last increment merged (0 before the first)`);
  if (m.helpers !== undefined && (!Array.isArray(m.helpers) || !m.helpers.every((h) => typeof h === "string"))) problems.push(`${path}: \`helpers\` is a list of paths`);
  if (!m.items || typeof m.items !== "object" || Array.isArray(m.items) || !Object.keys(m.items).length) {
    problems.push(`${path} maps no items`);
  } else {
    for (const [id, it] of Object.entries(m.items)) {
      if (!/^(PI|MNC)-\d+$/.test(id)) problems.push(`${path}: \`${id}\` is not a plan item id`);
      if (!Number.isInteger(it?.increment) || it.increment < 1) problems.push(`${path}: ${id} has no increment`);
      if (!["pending", "required"].includes(it?.state)) problems.push(`${path}: ${id}'s state must be \`pending\` or \`required\``);
      if (!Array.isArray(it?.tests) || !it.tests.length) problems.push(`${path}: ${id} has no test`);
      else if (!it.tests.every((x) => x && typeof x.file === "string" && typeof x.title === "string")) problems.push(`${path}: ${id}'s tests are {file, title}`);
    }
  }
  if (!problems.length) {
    for (const [id, it] of Object.entries(m.items)) {
      if (it.increment <= m.builtThrough && it.state !== "required") problems.push(`${path}: ${id} (increment ${it.increment}) is still pending, but builtThrough is ${m.builtThrough}`);
    }
  }
  return { manifest: m, problems };
}

const manifestsIn = (tree) =>
  tree.list(MANIFEST_DIR).filter((p) => /^\.agents\/acceptance\/[^/]+\.json$/.test(p)).map((p) => ({ path: p, ...parseManifest(p, tree.read(p)) }));

// ── the locked set ───────────────────────────────────────────────────────────

/**
 * The locked set of a revision: every manifest, its specs and helpers, and,
 * while any manifest exists, the repository's acceptance fixture. Ordinary
 * lane selection and shared helpers stay unlocked; reconciliation catches a
 * test that disappears.
 */
export function lockedFiles(tree, overlay) {
  const out = new Set();
  const ms = manifestsIn(tree);
  for (const m of ms) {
    out.add(m.path);
    if (!m.manifest) continue;
    for (const it of Object.values(m.manifest.items ?? {})) for (const x of it?.tests ?? []) if (x?.file) out.add(x.file);
    for (const h of m.manifest.helpers ?? []) out.add(h);
  }
  if (ms.length && overlay.fixture) out.add(overlay.fixture);
  return [...out].sort();
}

const fileHash = (text) => (text === null ? null : sha256(text));

/** The hash of a revision's locked set: what evidence must name, and what a success's base lock is. */
export function lockHash(tree, overlay) {
  const lines = lockedFiles(tree, overlay).map((p) => `${p}\t${fileHash(tree.read(p)) ?? "absent"}`);
  return sha256(lines.join("\n"));
}

const testKey = (x) => `${x.file}\u0000${x.title}`;

/**
 * A manifest change, classified. A strengthening move needs no agreement:
 * pending → required, builtThrough up by one, an appended digest, an added
 * item, test or helper. Anything else is a reason it is an amendment.
 */
export function manifestMove(before, after) {
  const reasons = [];
  if (before.plan !== after.plan || before.private !== after.private || before.feature !== after.feature) reasons.push("the plan it maps changed");
  if (!before.digests.every((d, i) => after.digests[i] === d)) reasons.push("an admitted digest was removed or reordered");
  if (after.builtThrough !== before.builtThrough && after.builtThrough !== before.builtThrough + 1) reasons.push(`builtThrough moved ${before.builtThrough} → ${after.builtThrough}`);
  for (const h of before.helpers ?? []) if (!(after.helpers ?? []).includes(h)) reasons.push(`helper \`${h}\` was dropped`);
  for (const [id, b] of Object.entries(before.items)) {
    const a = after.items?.[id];
    if (!a) {
      reasons.push(`${id} was removed`);
      continue;
    }
    if (a.increment !== b.increment) reasons.push(`${id} moved from increment ${b.increment} to ${a.increment}`);
    if (a.state !== b.state && !(b.state === "pending" && a.state === "required")) reasons.push(`${id} went ${b.state} → ${a.state}`);
    const keep = new Set((a.tests ?? []).map(testKey));
    for (const x of b.tests) if (!keep.has(testKey(x))) reasons.push(`${id}'s test "${x.title}" was unmapped`);
  }
  return reasons;
}

/**
 * The PR's changes to the base's locked set: one entry per locked path whose
 * content differs in the result, `strengthening` when no agreement is needed.
 */
export function lockedChanges(base, result, overlay) {
  const out = [];
  for (const p of lockedFiles(base, overlay)) {
    const b = base.read(p);
    const r = result.read(p);
    if (b === r) continue;
    if (r === null) {
      out.push({ path: p, strengthening: false, why: ["deleted"] });
      continue;
    }
    if (p.startsWith(MANIFEST_DIR)) {
      const pb = parseManifest(p, b);
      const pr = parseManifest(p, r);
      if (!pb.manifest || !pr.manifest || pr.problems.length) {
        out.push({ path: p, strengthening: false, why: pr.problems.length ? pr.problems : ["unreadable"] });
        continue;
      }
      const why = manifestMove(pb.manifest, pr.manifest);
      out.push({ path: p, strengthening: !why.length, why: why.length ? why : ["strengthening"] });
      continue;
    }
    out.push({ path: p, strengthening: false, why: ["edited"] });
  }
  return out;
}

/** The hash an amendment agrees to: every changed locked path, before and after. */
export function lockedDiffHash(changes, base, result) {
  const rows = changes.map((c) => [c.path, fileHash(base.read(c.path)), fileHash(result.read(c.path))]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  return sha256(JSON.stringify(rows));
}

// ── PR text ──────────────────────────────────────────────────────────────────

/**
 * The `Oracle source:` line, resolved. kind: "plan" (with `plan`, a path,
 * and `digest`), "none", "bugfix", "issue", "prototype", or "unknown".
 */
export function parseOracle(body) {
  const m = String(body ?? "").replace(/\r/g, "").match(/^[ \t]*\**Oracle source:\**[ \t]*(.+)$/im);
  if (!m) return null;
  const text = m[1].trim();
  const digest = text.match(/\b([0-9a-f]{64})\b/i)?.[1]?.toLowerCase() ?? null;
  const file = text.match(/((?:[\w.-]+\/)*[\w.-]+\.md)\b/)?.[1] ?? null;
  const priv = /\bprivate path\b/i.test(text);
  if (file) return { kind: "plan", file, plan: file.includes("/") ? file : `docs/plans/${file}`, name: file.split("/").pop(), digest, private: priv, text };
  if (/\bno plan\b/i.test(text)) return { kind: "none", text };
  if (/\bprototype phase\b/i.test(text)) return { kind: "prototype", text };
  if (/\b(tier [abc]|bugfix)\b/i.test(text)) return { kind: "bugfix", text };
  if (/#\d+/.test(text)) return { kind: "issue", text };
  return { kind: "unknown", text };
}

/** `Acceptance: <feature> increment <k>`, or null. */
export function parseAcceptanceLine(body) {
  const m = String(body ?? "").replace(/\r/g, "").match(/^[ \t]*Acceptance:[ \t]*([\w.-]+)[ \t]+increment[ \t]+(\d+)[ \t]*$/im);
  return m ? { feature: m[1], increment: Number(m[2]) } : null;
}

// ── amendments ───────────────────────────────────────────────────────────────

/**
 * Both assessors' agreement to this exact locked diff at this head, from
 * comments posted by the trusted login (`owner`; `trustedLogin` in
 * `machinery.mjs`). Each assessor's latest
 * such comment is the one read, so a refusal after an agreement stands.
 */
export function amendmentVerdict(comments, { owner, head, diffHash }) {
  const lines = [];
  const missing = [];
  for (const who of AMENDERS) {
    const mine = comments
      .map((c) => ({ c, h: String(c.body ?? "").replace(/\r/g, "").trimStart().split("\n")[0].trim().match(AMEND_HEADER) }))
      .filter(({ h }) => h && h[1] === who);
    const owned = mine.filter(({ c }) => String(c.user?.login ?? "").toLowerCase() === String(owner).toLowerCase());
    const ignored = mine.length - owned.length;
    const latest = owned.sort((a, b) => t(a.c.created_at) - t(b.c.created_at)).at(-1);
    const note = ignored ? ` (${ignored} not posted by the trusted account, ignored)` : "";
    if (!latest) {
      missing.push(`${who} missing`);
      lines.push(`  - ${who}: missing${note}.`);
      continue;
    }
    if (latest.h[2]) {
      missing.push(`${who} dispatch failed`);
      lines.push(`  - ${who}: dispatch failed${note}.`);
      continue;
    }
    const body = String(latest.c.body);
    const at = body.match(/Assessed at `?([0-9a-f]{7,40})`?,\s*locked diff `?([0-9a-f]{64})`?/i);
    // The rendered header's verdict field, read whole (PR #372 round 1): the
    // first `Verdict:` line, which the proxy renders, must be exactly
    // `Verdict: agree`. A qualified value is not an agreement.
    const field = body.replace(/\r/g, "").split("\n").find((l) => /^[ \t]*Verdict:/.test(l));
    const verdict = field === undefined ? null : field.trim() === "Verdict: agree" ? "agree" : field.trim().replace(/^Verdict:\s*/, "") || "empty";
    let why = null;
    if (!at) why = "no `Assessed at <head sha>, locked diff <sha256>` line";
    else if (!sameCommit(at[1], head)) why = `assessed head ${short(at[1])}, not the current head ${short(head)}`;
    else if (at[2].toLowerCase() !== diffHash) why = `agreed to locked diff ${short(at[2])}, not the current ${short(diffHash)}`;
    else if (verdict !== "agree") why = `verdict ${verdict ?? "absent"}`;
    if (why) missing.push(`${who}: ${why}`);
    lines.push(`  - ${who}: ${why ?? "agrees"}${note}.`);
  }
  return { ok: !missing.length, missing, lines };
}

// ── evidence ─────────────────────────────────────────────────────────────────

/** Every test in a set of Playwright JSON reports, with its suite path. */
export function flattenReports(reports) {
  const out = [];
  const walk = (suite, titles) => {
    const here = suite.title && suite.title !== suite.file ? [...titles, suite.title] : titles;
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) out.push({ file: spec.file ?? suite.file, title: [...here, spec.title].join(" › "), test });
    }
    for (const s of suite.suites ?? []) walk(s, here);
  };
  for (const r of reports) for (const s of r?.suites ?? []) walk(s, []);
  return out;
}

const stepErrors = (steps, title) => {
  for (const s of steps ?? []) {
    if (s.title === title) {
      const errs = [];
      const collect = (x) => {
        if (x.error?.message) errs.push(x.error);
        for (const c of x.steps ?? []) collect(c);
      };
      collect(s);
      return errs;
    }
    const inner = stepErrors(s.steps, title);
    if (inner) return inner;
  }
  return null;
};

// Playwright's JSON reporter writes a result's error as the step's message
// followed by a source snippet, and a step's error as the message alone
// (measured on @playwright/test 1.59.1; Codex on Overhypeme#2051). So a
// result error is the step's when its message, colour codes removed, begins
// with the step error's message, or when the two name the same location.
const plain = (m) => String(m ?? "").replace(/\u001b\[[0-9;]*m/g, "").trim();
const sameLocation = (a, b) => Boolean(a && b && a.file === b.file && a.line === b.line && a.column === b.column);
const fromStep = (err, inStep) =>
  inStep.some((s) => (plain(s.message) && plain(err.message).startsWith(plain(s.message))) || sameLocation(err.location, s.location));

/**
 * One test's outcome against its manifest state, or the reason it fails.
 * `pending`: expected to fail, inside `test.step("<item> obligation")` only.
 * `required`: must pass.
 */
export function judgeTest(item, state, test) {
  const last = test.results?.at(-1);
  if (!last || test.status === "skipped" || last.status === "skipped") return "was skipped";
  if (last.status === "interrupted") return "was interrupted";
  if (state === "required") {
    if (test.expectedStatus !== "passed") return `is expected to ${test.expectedStatus} by the fixture, but the manifest says required`;
    return last.status === "passed" ? null : `did not pass (${last.status})`;
  }
  if (last.status === "passed") return "passed, but the manifest says pending: promote it (pending → required) in the increment that delivers it";
  if (test.expectedStatus !== "failed") return "is pending in the manifest, but the fixture did not mark it expected to fail";
  const inStep = stepErrors(last.steps, `${item} obligation`);
  if (!inStep || !inStep.length) return `failed outside its obligation step (\`${item} obligation\`): ${last.errors?.[0]?.message ?? "no error recorded"}`;
  const stray = (last.errors ?? []).filter((e) => !fromStep(e, inStep));
  if (stray.length) return `failed outside its obligation step: ${stray[0].message}`;
  return null;
}

/** True when completed evidence names one lock and it is not `lock`: the case `keptEvidence` answers. */
export function namesOlderLock(evidence, lock) {
  if (evidence?.status !== "completed" || evidence.conclusion !== "success") return false;
  const locks = evidenceLocks(evidence.reports);
  return locks.size === 1 && !locks.has(lock);
}

/** The locks a set of reports says it tested. */
export function evidenceLocks(reports) {
  const out = new Set();
  for (const e of flattenReports(reports ?? [])) {
    for (const a of [...(e.test.annotations ?? []), ...(e.test.results?.at(-1)?.annotations ?? [])]) {
      if (a?.type === LOCK_ANNOTATION && a.description) out.add(String(a.description).toLowerCase());
    }
  }
  return out;
}

/**
 * The evidence against the resulting manifests: every test present and in its
 * state, and every lock-annotated test naming `expectedHash`.
 */
export function reconcile(manifests, evidence, { expectedHash, workflow = "Build", mismatch = null } = {}) {
  if (!evidence || evidence.status === "pending") return { state: "pending", problems: [], lines: [`- Waiting for the head's ${workflow} run: acceptance evidence is not in yet.`] };
  if (evidence.conclusion !== "success") return { state: "failure", problems: [`the head's ${workflow} run concluded ${evidence.conclusion}; its evidence is refused`], lines: [] };
  if (!evidence.reports || !evidence.reports.length) return { state: "failure", problems: [`the head's ${workflow} run has no acceptance results artifact`], lines: [] };
  const all = flattenReports(evidence.reports);
  const problems = [];
  const lines = [];
  const hashes = evidenceLocks(evidence.reports);
  if (!hashes.size) problems.push("the evidence names no lock: no test carries the fixture's `acceptance-lock` annotation");
  else if (hashes.size > 1) problems.push(`the evidence names ${hashes.size} different locks; it was not one run of one revision`);
  else {
    const [h] = hashes;
    if (h !== expectedHash) problems.push(mismatch ? mismatch(h) : `the evidence tested lock ${short(h)}, but this PR against the current base produces ${short(expectedHash)}: merge \`main\` in so a fresh ${workflow} run tests the current lock (a rerun of the old run cannot)`);
  }
  for (const { manifest } of manifests) {
    if (!manifest) continue;
    for (const [id, it] of Object.entries(manifest.items)) {
      for (const x of it.tests) {
        const hits = all.filter((e) => e.title === x.title && (e.file === x.file || x.file.endsWith(`/${e.file}`)));
        let why = null;
        if (!hits.length) why = "is missing from the results";
        else if (hits.length > 1) why = `appears ${hits.length} times in the results`;
        else why = judgeTest(id, it.state, hits[0].test);
        if (why) problems.push(`${manifest.feature} ${id}: "${x.title}" ${why}`);
        else lines.push(`  - ${manifest.feature} ${id}: "${x.title}" ${it.state === "required" ? "passed" : "failed inside its obligation step, as pending"}.`);
      }
    }
  }
  return { state: problems.length ? "failure" : "success", problems, lines };
}

// ── drift: evidence made before the lock moved (PLAN_LOCK_DRIFT.md) ─────────

const matching = (paths, globs) => {
  const res = globs.map(globToRegExp);
  return paths.filter((p) => res.some((re) => re.test(p)));
};
const manifestFiles = (m) => [m.path, ...Object.values(m.manifest?.items ?? {}).flatMap((it) => (it?.tests ?? []).map((x) => x.file)), ...(m.manifest?.helpers ?? [])];

/** The mapped tests of `now` that `then` did not hold as they are: what the older run did not test. */
export function testsNotRun(then, now) {
  const before = new Map();
  const same = (p) => then.read(p) === now.read(p);
  const helpersOf = (m) => [...(m.manifest.helpers ?? [])].sort();
  for (const m of manifestsIn(then)) {
    if (m.manifest) for (const [id, it] of Object.entries(m.manifest.items)) for (const x of it.tests) before.set(`${m.path}\u0000${id}\u0000${testKey(x)}`, { state: it.state, helpers: helpersOf(m) });
  }
  const out = [];
  for (const m of manifestsIn(now)) {
    if (!m.manifest) continue;
    const helpers = helpersOf(m);
    for (const [id, it] of Object.entries(m.manifest.items)) {
      for (const x of it.tests) {
        const b = before.get(`${m.path}\u0000${id}\u0000${testKey(x)}`);
        const helper = helpers.find((h) => !same(h));
        const why = !b ? "new" : b.state !== it.state ? `${b.state} → ${it.state}` : !same(x.file) ? "its spec changed" : helper || b.helpers.join() !== helpers.join() ? `its helper${helper ? ` \`${helper}\`` : " list"} changed` : null;
        if (why) out.push({ feature: m.manifest.feature, id, title: x.title, why });
      }
    }
  }
  return out;
}

/**
 * Whether evidence that names an older lock still stands, because everything
 * the base gained since that run is disjoint from the PR.
 *
 *   a.tested = { overlay, base: tree, result: tree, drift: [path] }
 *            | { why }   // could not be established, or not listed whole
 *
 * Every condition must hold; the first that does not is the answer, and the
 * ordinary rule (merge the base in, run again) then applies. Returns
 * { why } or { lines, notRun }.
 */
export function keptEvidence(a) {
  const { overlay: ov, tested } = a;
  // 1. Declared when the run was made, as it is now (the caller asks only then).
  if (!tested || tested.why) return { why: tested?.why ?? "what the run tested was not read" };
  if (!tested.overlay?.enabled || !tested.overlay.drift || tested.overlay.problems?.length) return { why: "`Lock drift: disjoint` was not declared on the base the run tested" };
  // 2. The run, whole, against what it tested: nothing it owed is dropped.
  const then = manifestsIn(tested.result);
  const broken = then.flatMap((m) => m.problems);
  if (broken.length) return { why: `the tested revision's manifests do not parse: ${broken[0]}` };
  const r = reconcile(then, a.evidence, { expectedHash: lockHash(tested.result, tested.overlay), workflow: ov.workflow });
  if (r.state !== "success") return { why: `the run does not reconcile with the revision it tested: ${r.problems[0] ?? r.state}` };
  // 3. Every change since is known: `readTested` answers `{ why }` otherwise.
  // 4. The PR does not change how the tests run.
  const both = (k) => [...new Set([...(ov[k] ?? []), ...(tested.overlay[k] ?? [])])];
  const runs = matching(a.changed, both("executionPaths"));
  if (runs.length) return { why: `this PR changes how the tests run (\`${runs[0]}\`)` };
  // 5. The shared fixture is one file, unchanged on either side.
  const fixture = ov.fixture;
  if (fixture !== tested.overlay.fixture || a.base.read(fixture) !== tested.base.read(fixture) || a.changed.includes(fixture)) return { why: "the acceptance fixture changed" };
  // 6. No product or locked file is in both.
  const drift = new Set(tested.drift);
  const locked = new Set([[a.base, ov], [a.result, ov], [tested.base, tested.overlay], [tested.result, tested.overlay]].flatMap(([t, o]) => lockedFiles(t, o)));
  const product = new Set(matching(a.changed, both("productPaths")));
  const shared = a.changed.filter((p) => drift.has(p) && (product.has(p) || locked.has(p)));
  if (shared.length) return { why: `both this PR and the base changed \`${shared[0]}\`` };
  // 7. Nothing the PR's own features are tested by moved.
  const mine = new Set(a.changed);
  for (const m of [...then, ...manifestsIn(a.result)]) {
    const own = manifestFiles(m);
    if (!own.some((p) => mine.has(p))) continue;
    const moved = own.find((p) => drift.has(p));
    if (moved) return { why: `\`${moved}\`, which \`${m.path}\` is tested by, changed on the base, and this PR changes that feature's tests` };
  }
  return { lines: r.lines, notRun: testsNotRun(tested.result, a.result) };
}

// ── the decision ─────────────────────────────────────────────────────────────

/**
 * The lock's verdict on one PR. Pure.
 *
 *   a = { overlay, owner, head, base: tree, result: tree, changed: [path], evidence, tested }
 *   evidence: undefined/null when not read, { status: "pending" }, or
 *             { status: "completed", conclusion, runId, attempt, reports: [PlaywrightJSON] }
 *   tested: what an older run tested (`keptEvidence`), read only when it is needed
 *   ctx = { body, comments, exempt }   // exempt: the PR's Review class, or null
 *
 * Returns { state, description, problems, lines, baseLock, resultLock, notRun };
 * notRun: null, or how many changed locked tests kept evidence does not cover.
 * The lock is checked whatever the PR's class, and no waiver opens it; the
 * delivery and execution checks apply to non-exempt PRs only (MNC-1).
 */
export function decideAcceptance(a, { body = "", comments = [], exempt = null } = {}) {
  const ov = a.overlay;
  const problems = [...(ov.problems ?? [])];
  const lines = [];
  const baseLock = lockHash(a.base, ov);
  const resultLock = lockHash(a.result, ov);
  let notRun = null;
  const done = (state) => ({
    state,
    notRun,
    description: state === "failure" ? `acceptance lock: ${problems[0]}${problems.length > 1 ? ` (+${problems.length - 1} more)` : ""}` : state === "pending" ? "waiting for acceptance evidence" : `lock ${short(baseLock)}`,
    problems,
    lines,
    baseLock,
    resultLock,
  });
  if (problems.length) return done("failure");

  // 1. The lock: changes to the base's locked set.
  const changes = lockedChanges(a.base, a.result, ov);
  const needing = changes.filter((c) => !c.strengthening);
  if (needing.length) {
    const diffHash = lockedDiffHash(changes, a.base, a.result);
    const v = amendmentVerdict(comments, { owner: a.owner, head: a.head, diffHash });
    lines.push(`- **Locked changes** (locked diff \`${diffHash}\`): ${needing.map((c) => `\`${c.path}\` (${c.why.join("; ")})`).join(", ")}.`);
    lines.push(...v.lines);
    if (!v.ok) {
      problems.push(`locked tests changed without both assessors' agreement (${v.missing.join(", ")})`);
      lines.push("  - **Recovery:** revert the change, or dispatch `review-proxy.mjs --acceptance-amendment`; no waiver or review class opens the lock.");
    } else lines.push("  - Amendment agreed by Astra and the Fable assessor for this head and locked diff.");
  } else if (changes.length) lines.push(`- Strengthening moves only: ${changes.map((c) => `\`${c.path}\``).join(", ")}.`);

  const resultManifests = manifestsIn(a.result);
  for (const m of resultManifests) for (const p of m.problems) problems.push(p);
  if (exempt) {
    lines.push(`- Delivery and execution checks do not apply to a \`${exempt}\` PR; the lock does.`);
    return done(problems.length ? "failure" : "success");
  }

  const baseManifests = manifestsIn(a.base);
  const baseBy = new Map(baseManifests.map((m) => [m.path, m]));
  const oracle = parseOracle(body);

  // 2. Admission: a manifest this PR adds, or a plan revision it admits.
  const admitting = [];
  for (const m of resultManifests) {
    if (!m.manifest) continue;
    const before = baseBy.get(m.path)?.manifest;
    const grew = before && m.manifest.digests.length > before.digests.length;
    if (before && !grew) continue;
    admitting.push(m);
    const label = before ? "Revised acceptance PR" : "Acceptance PR";
    if (before && m.manifest.builtThrough !== before.builtThrough) problems.push(`a revised acceptance PR does not advance builtThrough (${m.path}: ${before.builtThrough} → ${m.manifest.builtThrough})`);
    if (!before && m.manifest.builtThrough !== 0) problems.push(`${m.path}: a new manifest starts at builtThrough 0`);
    const newest = m.manifest.digests.at(-1);
    if (!oracle || oracle.kind !== "plan" || !oracle.digest) problems.push(`${m.path}: the PR's \`Oracle source:\` line must name the plan and its sha256 digest`);
    else if (oracle.digest !== newest) problems.push(`${m.path}: its newest digest ${short(newest)} is not the Oracle source digest ${short(oracle.digest)}`);
    for (const it of Object.values(m.manifest.items)) {
      for (const x of it.tests) if (a.result.read(x.file) === null) problems.push(`${m.path}: spec \`${x.file}\` does not exist`);
    }
    for (const h of m.manifest.helpers ?? []) if (a.result.read(h) === null) problems.push(`${m.path}: helper \`${h}\` does not exist`);
    if (m.manifest.private) {
      lines.push(`- ${label} \`${m.path}\`: private path, checked for internal completeness only (the plan is not in the tree).`);
      continue;
    }
    const text = a.result.read(m.manifest.plan);
    if (text === null) {
      problems.push(`${m.path}: plan \`${m.manifest.plan}\` does not exist`);
      continue;
    }
    if (sha256(text) !== newest) problems.push(`${m.path}: plan \`${m.manifest.plan}\` has digest ${short(sha256(text))}, not the admitted ${short(newest)}`);
    const plan = parsePlan(text);
    problems.push(...plan.problems);
    for (const item of plan.items) {
      const it = m.manifest.items[item.id];
      if (!it) problems.push(`${item.id} has no test in ${m.path}`);
      else if (item.increment === null) problems.push(`the plan assigns ${item.id} no increment`);
      else if (it.increment !== item.increment) problems.push(`${item.id} is mapped to increment ${it.increment}, but the plan assigns increment ${item.increment}`);
    }
    for (const id of Object.keys(m.manifest.items)) if (!plan.items.some((i) => i.id === id)) problems.push(`${m.path} maps ${id}, which the plan does not have`);
    lines.push(`- ${label} \`${m.path}\`: ${Object.keys(m.manifest.items).length} items against \`${m.manifest.plan}\` at ${short(newest)}.`);
  }

  // 3. Delivery: a product PR names its oracle, and a locked plan's increment.
  const matchers = ov.productPaths.map(globToRegExp);
  const product = a.changed.some((p) => matchers.some((re) => re.test(p)));
  if (product) {
    if (!oracle) problems.push("a product PR carries no `Oracle source:` line");
    else if (oracle.kind === "unknown") problems.push(`the \`Oracle source:\` line does not resolve: "${oracle.text}"`);
    else if (oracle.kind !== "plan") lines.push(`- Delivery: \`Oracle source:\` is ${oracle.kind === "none" ? "`no plan`" : `a ${oracle.kind}`}; no increment is owed.`);
    else deliver(a, oracle, { body, baseManifests, resultManifests, admitting, problems, lines });
  }

  // 4. Execution: the head's results reconcile with the resulting manifests.
  const execution = (ov.executionPaths ?? []).map(globToRegExp);
  const runsChanged = a.changed.some((p) => execution.some((re) => re.test(p)));
  if (runsChanged && !product) lines.push("- Execution paths changed: the head's evidence must still cover every locked test.");
  const touched = product || runsChanged || a.changed.some((p) => p.startsWith(MANIFEST_DIR)) || changes.length > 0;
  let pending = false;
  if (touched && ov.release) lines.push("- Execution: not run on this PR. The locked tests run whole on the default branch, and a release needs them green.");
  else if (touched) {
    let r = reconcile(resultManifests, a.evidence, { expectedHash: resultLock, workflow: ov.workflow });
    if (ov.drift && namesOlderLock(a.evidence, resultLock)) {
      const kept = keptEvidence(a);
      if (kept.why) lines.push(`- Results from before the lock moved are not kept: ${kept.why}.`);
      else {
        notRun = kept.notRun.length;
        r = { state: "success", problems: [], lines: kept.lines };
        lines.push(`- **Results kept**: the lock moved since this run, and nothing the base gained touches what this PR touches. ${notRun} changed locked test${notRun === 1 ? "" : "s"} not run here; the default branch runs ${notRun === 1 ? "it" : "them"} after the merge${notRun ? ":" : "."}`);
        lines.push(...kept.notRun.map((x) => `  - ${x.feature} ${x.id}: "${x.title}" (${x.why}).`));
      }
    }
    problems.push(...r.problems);
    lines.push(...r.lines);
    pending = r.state === "pending";
  }
  return done(problems.length ? "failure" : pending ? "pending" : "success");
}

function deliver(a, oracle, { body, baseManifests, resultManifests, admitting, problems, lines }) {
  const byPlan = (ms) =>
    ms.find((m) => m.manifest && (oracle.private ? m.manifest.private === oracle.name : m.manifest.plan === oracle.plan));
  const admitted = byPlan(admitting);
  if (admitted) {
    lines.push(`- Delivery: this PR admits \`${admitted.path}\`; no increment is owed.`);
    return;
  }
  const m = byPlan(baseManifests);
  if (!m) {
    if (oracle.private) {
      lines.push(`- Delivery: private-path plan \`${oracle.name}\` has no manifest; it predates the lock.`);
      return;
    }
    const text = a.result.read(oracle.plan);
    if (text === null) problems.push(`the \`Oracle source:\` line names \`${oracle.file}\`, which does not exist`);
    else if (parsePlan(text).lockRequired) problems.push(`\`${oracle.plan}\` is marked \`Acceptance lock: required\`, but no admitted manifest maps it: its acceptance PR merges first`);
    else lines.push(`- Delivery: \`${oracle.plan}\` predates the acceptance lock.`);
    return;
  }
  if (!oracle.digest || !m.manifest.digests.includes(oracle.digest)) {
    problems.push(`the Oracle source cites digest ${oracle.digest ? short(oracle.digest) : "(none)"}, which \`${m.path}\` has not admitted: a revised acceptance PR admits a plan revision first`);
    return;
  }
  const line = parseAcceptanceLine(body);
  const after = resultManifests.find((r) => r.path === m.path)?.manifest;
  const k = m.manifest.builtThrough + 1;
  if (!line) {
    problems.push(`a PR citing \`${oracle.name}\` carries no \`Acceptance: ${m.manifest.feature} increment ${k}\` line`);
    return;
  }
  if (line.feature !== m.manifest.feature) problems.push(`the Acceptance line names \`${line.feature}\`, but \`${oracle.name}\` maps \`${m.manifest.feature}\``);
  if (line.increment !== k) problems.push(`the Acceptance line claims increment ${line.increment}; ${m.manifest.feature} expected increment ${k} (builtThrough is ${m.manifest.builtThrough})`);
  if (!after) {
    problems.push(`this PR deletes \`${m.path}\``);
    return;
  }
  if (after.builtThrough !== line.increment) problems.push(`\`${m.path}\` must set builtThrough to ${line.increment}; it says ${after.builtThrough}`);
  for (const [id, it] of Object.entries(after.items)) {
    if (it.increment <= line.increment && it.state !== "required") problems.push(`${id} (increment ${it.increment}) is still pending: promote it to required with the behaviour`);
  }
  lines.push(`- Delivery: ${m.manifest.feature} increment ${line.increment} against \`${oracle.name}\` at ${short(oracle.digest)}.`);
}

/**
 * The after-merge audit (Q4: 1). The merged commit's changes to its parent's
 * locked set; `needs` lists those that are not strengthening moves. The
 * caller checks the merged PR's amendment evidence against `diffHash`.
 */
export function auditMerge(parent, commit, overlay) {
  const changes = lockedChanges(parent, commit, overlay);
  return {
    changes,
    needs: changes.filter((c) => !c.strengthening),
    diffHash: lockedDiffHash(changes, parent, commit),
    lockBefore: lockHash(parent, overlay),
    lockAfter: lockHash(commit, overlay),
  };
}

/** A default-branch run against its own commit's lock, exactly as a PR's evidence is judged. Pure. */
export function reconcileCommit(tree, evidence, overlay) {
  const ms = manifestsIn(tree);
  const broken = [...(overlay.problems ?? []), ...ms.flatMap((m) => m.problems)];
  if (broken.length) return { state: "failure", problems: broken, lines: [] };
  if (!ms.length) return { state: "success", problems: [], lines: [] };
  const lock = lockHash(tree, overlay);
  return reconcile(ms, evidence, { expectedHash: lock, workflow: overlay.workflow, mismatch: (h) => `the evidence tested lock ${short(h)}, but the commit's is ${short(lock)}` });
}

// ── git-backed trees, for the CLI and review-proxy ──────────────────────────

const defaultGit = (args, cwd) => execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });

/** A tree of one git revision. */
export function gitTree(root, rev, { git = defaultGit } = {}) {
  const names = git(["ls-tree", "-r", "--name-only", rev], root).split("\n").filter(Boolean);
  const present = new Set(names);
  return {
    read(p) {
      if (!present.has(p)) return null;
      return git(["show", `${rev}:${p}`], root);
    },
    list(prefix) {
      return names.filter((p) => p.startsWith(prefix)).sort();
    },
  };
}

/**
 * The PR's result as the gate computes it: the base with the paths the PR
 * changed since the merge base laid over it at the head's content.
 */
export function gitResultTree(root, baseRev, headRev, { git = defaultGit } = {}) {
  const base = gitTree(root, baseRev, { git });
  const head = gitTree(root, headRev, { git });
  const mergeBase = git(["merge-base", baseRev, headRev], root).trim();
  const changed = new Set(git(["diff", "--name-only", "--no-renames", mergeBase, headRev], root).split("\n").filter(Boolean));
  const listing = [...new Set([...base.list(""), ...head.list("")])];
  return {
    changed: [...changed].sort(),
    base,
    result: {
      read: (p) => (changed.has(p) ? head.read(p) : base.read(p)),
      list: (prefix) => listing.filter((p) => p.startsWith(prefix) && (changed.has(p) ? head.read(p) !== null : base.read(p) !== null)).sort(),
    },
  };
}

/** The locked diff of the checked-out branch against a base ref: what an amendment is asked about. */
export function localLockedDiff(root, { baseRev = "origin/main", headRev = "HEAD", git = defaultGit } = {}) {
  const { base, result, changed } = gitResultTree(root, baseRev, headRev, { git });
  const overlay = parseOverlay(base.read(OVERLAY_PATH));
  if (!overlay.enabled) return { enabled: false };
  const changes = lockedChanges(base, result, overlay);
  return {
    enabled: true,
    head: git(["rev-parse", headRev], root).trim(),
    base: git(["rev-parse", baseRev], root).trim(),
    changed,
    changes,
    diffHash: lockedDiffHash(changes, base, result),
    baseLock: lockHash(base, overlay),
    resultLock: lockHash(result, overlay),
  };
}

// ── CLI ─────────────────────────────────────────────────────────────────────

export const USAGE = `usage:
  node scripts/acceptance-lock.mjs hash [--ref <rev>]      the lock hash of a revision (default origin/main)
  node scripts/acceptance-lock.mjs diff [--base <rev>]     the checked-out branch's locked diff against a base (default origin/main)`;

export function cli(argv, { root = process.cwd(), git = defaultGit, out = console.log } = {}) {
  const [cmd, ...rest] = argv;
  const flag = (name, dflt) => {
    const i = rest.indexOf(name);
    return i >= 0 && rest[i + 1] ? rest[i + 1] : dflt;
  };
  if (cmd === "hash") {
    const ref = flag("--ref", "origin/main");
    const tree = gitTree(root, ref, { git });
    const overlay = parseOverlay(tree.read(OVERLAY_PATH));
    if (!overlay.enabled) {
      out(`disabled — ${ref} declares no *Acceptance lock: enabled*`);
      return 0;
    }
    const h = lockHash(tree, overlay);
    out(`${h} (lock ${short(h)}) at ${git(["rev-parse", ref], root).trim()}`);
    return 0;
  }
  if (cmd === "diff") {
    const d = localLockedDiff(root, { baseRev: flag("--base", "origin/main"), git });
    out(JSON.stringify(d.enabled ? { head: d.head, base: d.base, diffHash: d.diffHash, changes: d.changes, baseLock: d.baseLock, resultLock: d.resultLock } : d, null, 2));
    return 0;
  }
  out(USAGE);
  return 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.exitCode = cli(process.argv.slice(2));
  } catch (e) {
    console.error(`acceptance-lock: ${e.message}`);
    process.exitCode = 1;
  }
}
