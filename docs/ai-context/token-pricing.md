<!-- SYNCED FROM KITT — do not edit in a consumer repo. Local edits are overwritten by the next sync and their reasoning is lost; change KITT instead. -->
# Token pricing — the published list prices a cost figure uses

**What this is.** The per-million-token list prices that a cost figure
converts tokens with — a review request's one-line cost statement
(`claude-core.md`, *The ship gate*), a routing comparison between tiers
(the `model-routing` skill), an Astra run's priced usage. (A per-turn spend
line used to be the main reader; David retired it on 2026-11-04,
`claude-core.md`, *A reversible choice proceeds, and every hand-back says
what it did*, rule 2.) They are read from the vendors'
published pricing pages, quoted here with the date they were read, and
**refreshed at KITT's `/maintenance` pass** (the `maintenance` skill,
step 6b) — the one source; a consumer's copy is vendored and read-only, and
a consumer's pass reports its dates rather than editing it.
A cost figure cites a rate from this table; `unable to verify` is for a model
this table does not carry, never for a rate it does (David, 2026-10-11:
*"Why do you keep saying you can't verify the list price for tokens? They're
published!"*).

## Anthropic — Claude API list prices

Read 2027-01-01 from
<https://platform.claude.com/docs/en/about-claude/pricing> (the `.md` form of
the page). Every figure already here was unchanged; the Claude Sonnet 5.6 row
is new. The Opus 5.5 and Sonnet 5.5 rows stay so an earlier run can still be
priced; each costs the same as its successor. Standard tier; USD per million
tokens. Rows quoted as the page prints them, whitespace collapsed and the
cache-read column's footnote markers dropped (the footnotes state the
multiplier the figure already applies):

```
| Claude Fable 5.2 | $8 / MTok | $10 / MTok | $16 / MTok | $0.20 / MTok | $40 / MTok |
| Claude Fable 5.1 | $10 / MTok | $12.50 / MTok | $20 / MTok | $0.25 / MTok | $50 / MTok |
| Claude Opus 5.6 | $4 / MTok | $5 / MTok | $8 / MTok | $0.20 / MTok | $20 / MTok |
| Claude Opus 5.5 | $4 / MTok | $5 / MTok | $8 / MTok | $0.20 / MTok | $20 / MTok |
| Claude Sonnet 5.6 | $2 / MTok | $2.50 / MTok | $4 / MTok | $0.10 / MTok | $10 / MTok |
| Claude Sonnet 5.5 | $2 / MTok | $2.50 / MTok | $4 / MTok | $0.10 / MTok | $10 / MTok |
| Claude Haiku 5.5 (for prompts up to 100,000 tokens) | $0.10 / MTok | $0.125 / MTok | $0.20 / MTok | $0.01 / MTok | $0.50 / MTok |
| Claude Haiku 5.5 (for prompts over 100,000 tokens) | $0.50 / MTok | $0.625 / MTok | $1 / MTok | $0.05 / MTok | $2.50 / MTok |
```

Columns, in the page's order: base input, 5-minute cache write, 1-hour cache
write, cache read, output.

| Model | Input | Cache write 5m | Cache write 1h | Cache read | Output |
|---|---|---|---|---|---|
| Claude Fable 5.2 (`claude-fable-5-2`) | $8 | $10 | $16 | $0.20 | $40 |
| Claude Fable 5.1 (`claude-fable-5-1`) | $10 | $12.50 | $20 | $0.25 | $50 |
| Claude Opus 5.6 (`claude-opus-5-6`) | $4 | $5 | $8 | $0.20 | $20 |
| Claude Opus 5.5 (`claude-opus-5-5`) | $4 | $5 | $8 | $0.20 | $20 |
| Claude Sonnet 5.6 (`claude-sonnet-5-6`) | $2 | $2.50 | $4 | $0.10 | $10 |
| Claude Sonnet 5.5 (`claude-sonnet-5-5`) | $2 | $2.50 | $4 | $0.10 | $10 |
| Claude Haiku 5.5 (`claude-haiku-5-5`), prompt ≤ 100K | $0.10 | $0.125 | $0.20 | $0.01 | $0.50 |
| Claude Haiku 5.5, prompt > 100K | $0.50 | $0.625 | $1 | $0.05 | $2.50 |

## OpenAI — the Codex reviewer (Astra)

### `gpt-6.3-astra` — the `strongestCodex` pin since 2026-12-12

Read 2026-12-12, and again unchanged 2027-01-01, from the model page,
<https://developers.openai.com/api/docs/models/gpt-6.3-astra>, which prints
every figure below itself, long-context ones included (none is derived).
Standard tier; USD per million tokens. Quoted as the page
prints them:

> Input $8.00 · Cached input $0.40 · Cache writes $10.00 · Output $40.00
>
> The cache write price covers 30 minutes of retention. A 12-hour cache write
> costs $20 per million tokens for short-context requests at Standard pricing.
>
> Above 272,000 input tokens, long-context rates apply to the entire request.
> Standard input costs $16, cached input costs $0.80, and output costs $60 per
> million tokens. Cache writes cost $20 for 30 minutes or $40 for 12 hours per
> million tokens.

| Model | Input | Cached input | Cache write 30m | Cache write 12h | Output |
|---|---|---|---|---|---|
| `gpt-6.3-astra` (the `strongestCodex` pin), prompt ≤ 272K | $8 | $0.40 | $10 | $20 | $40 |
| `gpt-6.3-astra`, prompt > 272K | $16 | $0.80 | $20 | $40 | $60 |

The 272K threshold, the per-bucket formula and the 12-hour pricing of the
CLI's cache-write bucket below apply to this model unchanged.

### `gpt-6-astra` — the pin until 2026-12-12

Kept so a run logged before the bump can still be priced; a new run under the
pin above is priced from the rows above, never these.

Read 2026-11-01 from <https://developers.openai.com/api/docs/pricing>, the
rendered HTML fetched directly (`openai.com/api/pricing` answered 403 to this
container's fetch on 2026-10-12). Standard tab; USD per million tokens.
Header and row as the page's text-token table prints them:

```
| Model | Input | Output | Cached input | 30m write | 12h write |
| gpt-6-astra | $10.00 | $50.00 | $1.00 | $12.50 | $25.00 |
```

The page no longer prints long-context figures for this model. The long-context
row below is **derived, not quoted**, from the rule the `gpt-6-astra` model
page (<https://developers.openai.com/api/docs/models/gpt-6-astra>) prints,
read the same day: "Prompts with more than 272K input tokens are priced at 2x
input and cache rates and 1.5x output for the full request." The derived
figures for input, cached input, the 30-minute write and output match the
long-context columns the pricing page printed on 2026-10-12.

On 2027-01-01 the pricing page's flagship table no longer listed this model.
Its full model list still carried input $10, cached input $1, cache write
$12.50 and output $50, and the model page printed the same four figures and
the same long-context rule. The 12-hour write is therefore the 2026-11-01
reading, which neither page prints for this model any more.

| Model | Input | Cached input | Cache write 30m | Cache write 12h | Output |
|---|---|---|---|---|---|
| `gpt-6-astra`, prompt ≤ 272K | $10 | $1 | $12.50 | $25 | $50 |
| `gpt-6-astra`, prompt > 272K (derived: 2x input and cache, 1.5x output) | $20 | $2 | $25 | $50 | $75 |

Until 2026-11-01 the page printed one cache-write column, at the figure it
now prints as the 30-minute write, and the model page still prints that
single figure; the 12-hour write is new, and every other short-context
figure is unchanged from the 2026-10-12 read. **The CLI's cache-write bucket
does not say which retention it bought, so it is priced at the 12-hour rate**
— the higher of the two, which overstates and never understates, the side
the long-context and Haiku rules below take for the same reason. Every probe
so far has read that bucket as 0, so the choice has not yet moved a figure.

### Pricing an Astra run — per bucket, never by the proxy

An Astra run is the one dispatch with a real reading: `review-proxy.mjs` and
`plan-review.mjs` run `codex exec --json` and print the `turn.completed`
event's five usage buckets (`usage in … (cached …, cache-write …) out …
(reasoning …)`; measured on codex-cli 0.160.0, 2026-10-11). So an Astra
figure is priced **per bucket, not by the blended proxy below**:
`(input − cached − cache-write) × input rate + cached × cached rate +
cache-write × cache-write rate + output × output rate`.

Three readings behind that formula, each settled rather than assumed:

- **Cached and cache-write sit inside `input_tokens`** — OpenAI's Responses
  API describes `input_tokens_details` as "A detailed breakdown of the input
  tokens", its `cached_tokens` as "The number of tokens that were retrieved
  from the cache" and its `cache_write_tokens` as "The number of input tokens
  that were written to the cache" (read 2026-10-12), and both probes read
  cached below input (12,288 of 17,967 and 28,160 of 32,193); cache-write read
  0 in both, so its nesting rests on the schema. Both are subtracted before
  the base rate applies.
- **Reasoning sits inside `output_tokens`** and is never added again. OpenAI's
  Responses API describes `output_tokens_details` as "A detailed breakdown of
  the output tokens", and its example totals input plus output alone (328 +
  52 = 380 with `reasoning_tokens: 0`); the CLI copies both counters straight
  from the turn total. So `reasoning_output_tokens` is diagnostic, not a
  bucket (Codex, KITT #199 round 2).
- **The usage is the turn's cumulative total, but the 272K threshold is per
  request** — "Prompts with more than 272K input tokens are priced at 2x input
  and cache rates and 1.5x output for the full request" (the `gpt-6-astra`
  model page, read 2026-10-12 and again, unchanged, 2027-01-01), and the CLI's `turn.completed` is built from
  the turn's running `total`. A turn of several tool-using requests can sum
  past 272K with every request short. So: **`input_tokens` at or under
  272,000 is priced exactly from the short row** — no single request can
  exceed the turn's total. **Above it, the figure is an upper bound priced
  from the long-context row, and the figure says so** (`≤ $X, long-context
  row as ceiling`), since which requests crossed is not in the reading. That
  overstates and never understates, the side the Haiku rule below takes for
  the same reason (Codex, KITT #199 round 2).

A run whose log says `usage not reported` is `unable to verify` in any
cost figure, as the rule at the top says. That covers a usage object lacking
any of the five buckets, the CLI's all-zero default for a turn that reported
no usage at all, and a stream in which the CLI rerouted the run to another
model — whose counts would be priced at the wrong rates (KITT #197
items 4 and 5). (This replaces the single $15/M Astra proxy row and
answers Overhype.me #639 `4243652049` and DojoOS #8 `4243765922`.)

## How a cost figure converts harness tokens — the blended proxy

The harness reports one number per turn, the `<total_tokens>` count
differenced, and a task notification reports one usage figure per Claude
subagent (an Astra run is the exception, priced per bucket above).
Neither splits input from output or cache reads from fresh input, so no
figure can price each bucket at its own rate. **The proxy is a
judgement, named as one**: price every harness-counted token at the model's
base input rate plus half again, which stands in for the output share and the
cache-write premium in an agent turn (an input-heavy mix — roughly nine
tokens read for one written, with reads mostly cached, lands near that
figure under the table above; nothing measures the true mix, so this is the
assumption the line rests on, not a reading).

| Role | Model | Proxy rate per million tokens |
|---|---|---|
| Main loop on Fable, build report | Claude Fable 5.2 | $12 |
| Main loop on Opus, a build session, Fable assessor (Opus since 2026-12-21) | Claude Opus 5.6 | $6 |
| Sonnet subagents (sweep readers, investigations) | Claude Sonnet 5.6, and 5.5 before it | $3 |
| Haiku subagents, dispatch reported at 100,000 tokens or fewer | Claude Haiku 5.5 | $0.15 |
| Haiku subagents, dispatch reported above 100,000 tokens | Claude Haiku 5.5 | $0.75 |
| Astra (Codex CLI) | `gpt-6.3-astra` | none — priced per bucket from its reported usage (above) |

Haiku has two list tiers, by prompt length, and the harness reports one
total per dispatch with no prompt/output split — so the total is the
stand-in: a Haiku dispatch whose reported usage exceeds 100,000 tokens is
priced at the long-context row for all of its tokens. That overstates a
dispatch that crossed the line late and never understates one, which is the
side to err on for a figure a budget is weighed against (Codex, Overhype.me #639).

A cost figure names the rate it used (`proxy $12/M Fable`) so the reader can
re-derive the figure when this table moves. The proxy rule above changes only
by a decision recorded here; the rates change at every refresh.

## Refreshing this table

At **KITT's** `/maintenance`, step 6b — and only there, since this
file is payload and a consumer's copy is overwritten by the next sync: fetch
both pricing pages, re-quote the rows for every model this table names and
for any new model KITT's own `.agents/machinery.json` pins, update
the two tables and each section's read date, and recompute the proxy column
from the rule above. A consumer that pins a model this table does not carry
gets its row by a pull request to KITT, never by a local edit — a
consumer's pins are its own, so KITT's pass cannot see them, and
until the row lands every cost figure there reads `unable to verify`, which
is the signal to open that pull request. A consumer's `/maintenance` reads
this table and reports each section's read date and how old it is; it never
edits it, and it does not judge the copy stale against KITT's pass,
whose date it has no way to read — a newer table reaches a consumer only by
the next sync from KITT. A page that cannot be fetched leaves its
section as is with the old date, and the maintenance report says so — a
stale rate with its date is a reading; a guessed one is not.
