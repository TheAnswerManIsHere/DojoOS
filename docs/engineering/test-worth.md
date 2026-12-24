<!-- SYNCED FROM KITT — do not edit in a consumer repo. Local edits are overwritten by the next sync and their reasoning is lost; change KITT instead. -->

# Every test proves it works and deserves to exist

David, 2026-12-23: *"I want proof that every test works and deserves to exist.
If it doesn't work or doesn't provide real value, remove it. Optimize by
improving how tests work and making sure they add the value they're supposed
to. If they don't, either fix them or remove them."*

A passing test proves nothing by itself: a test that has never been seen to
fail may be excellent or may be looking at the wrong page. In a random sample
of 25 of one product's browser tests, 3 did not notice the break they were
there for, and others repeated a check made elsewhere.

## The three questions

1. **Does it work?** The behaviour it protects is broken on purpose, where a
   person would meet it, and the test fails for that reason. A fault that turns
   out not to touch what the person meets is redone, never counted.
2. **Does nothing cheaper already show it?** The cheaper tests run against the
   same fault. Where one fails for the same reason, the dearer copy goes,
   unless it also proves something only it can: real layout, focus, a browser's
   own behaviour, or that the parts are wired together.
3. **Would the break matter?** Someone loses money, access, privacy or work, or
   cannot use or understand a screen; or it breaks the law or a standard David
   set. A test of a detail nobody would act on goes, working or not.

One wrong answer means **fix it, move it to a cheaper test, merge it into
another, or remove it**.

## A new test

- **It is seen to fail before it merges.** The pull request names the fault, one
  line per behaviour; related cases share one. A bug fix's regression test
  already does this by failing on the old code.
- **It is the cheapest test that shows the behaviour as the person meets it.** A
  browser test says what a cheaper one could not show.
- **It checks what no other test does.** The same check on another page belongs
  in the visit that page already gets; the same check at another screen size
  needs a reason that size can fail alone.

**A locked acceptance test** answers the same three questions, with a floor:
every plan item keeps at least one test that drives the product as a user
would, however cheap another test is, so question 2 weighs one such test only
against another. Its `pending` state is the first proof where the behaviour
does not exist yet. Changing or removing one still needs both assessors'
agreement ([`planning-contract.md`](../ai-context/planning-contract.md), section 9).

## Removing a test

A wrong removal is silent: nothing fails until a real break gets through. So the
pull request names each test or group it removes and the question it failed. For
a duplicate, it names the test that stays and was seen to fail on every fault
the removed one caught. A bug's regression test goes only when a remaining test
fails on that same bug.

## Judging tests that are already there

Dearest first, by measured time. For each test file, run a set of faults across
the behaviour it covers against the whole file and the related cheaper tests;
the grid shows which tests are the only ones to notice something. A suite too
large to do by hand is put through an automatic fault tool, whole.

**Every test kept is accounted for**: a fault it noticed, and why that matters.
Related tests may share evidence that shows what each adds. A sample says where
to look first; it proves only the tests in it, and the rest are listed as
unproven until they are done. Results stay in the repository whose tests they
are.

## What continuous integration owes

**A change to tests or continuous integration that any product could use is
built in KITT and reaches the others by sync.** Only what is about one product,
its pages, suites, runners or business rules, is built there (David,
2026-12-23).

- **Only an explicit "not needed" skips a suite.** A missing or unreadable
  answer runs it: a skipped required job reports success.
- **A change is compared with the `main` it started from**, never with `main`'s
  newest commit, which moves while the run is going.
- **A document a test reads is code** to whatever decides which suites run.
- **A leftover "run only this test" marker fails the run.**
- **The checks that guard merging are tested in CI themselves.**
