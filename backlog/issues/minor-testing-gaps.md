# Minor testing gaps

*Found 2026-10-21 in a project review. Small enough to bundle; split any item out when it is picked up.*

## Mutation testing is not in PR CI

Mutation testing runs in the pre-push hook and the release workflow only ([testing guide](../../tests/README.md)). A push with `--no-verify`, or a pull request from a clone without the hooks, can merge a surviving mutant that only the next release finds, under a 100% threshold. The utils configuration runs in process and fast, so it could run on every pull request at little cost.

**Done when** a pull request runs at least the utils mutation configuration, or the testing guide records why release is soon enough.

## Expectations pin framework wording to exact versions

`SKIP_SIGNAL_MESSAGES`, `SOFT_FAILURE_WORDING` and the Playwright "No tests found" match in `core/tests/acceptance/support/common.ts` hold the exact text of Mocha 11.7.6, Vitest 5.0.2 and Playwright 1.63.0. A routine runner bump breaks the suite for reasons unrelated to Exempla.

**Done when** each match uses the error's name or a stable substring, or the version-pinned wordings are listed in one place as an upgrade checklist ([runner tooling](./runner-tooling.md) holds the ledger).

## The committed mutation test lists churn

`core/mutation-tests.txt` (4,584 lines) and `adapters/mutation-tests.txt` (1,128 lines) are rewritten by every gated run. `merge=union` resolves local merges, but GitHub's pull request merge ignores it (`adapters/README.md`), so the lists conflict once two open pull requests each rewrite one.

**Done when** the lists stop conflicting on GitHub merges: generated in CI, cached outside the repo, or kept with a merge procedure contributors can follow.

## A timeout erases a mutant's killer from the test list

Core's gate rewrites `mutation-tests.txt` as exactly its run's killers (`killersIn(merged)` in `adapters/mutation-gate/src/gate.ts`). A mutant detected by a timeout or a run error names no killer. So a run that times out a mutant drops the killer the list held for it, and the next run's round 1 has no test that kills it. The mutant falls through to whole-suite rounds until a variant's suite kills it.

Seen on 2026-10-29, on the three mutants of `core/src/registration.ts:285`: the condition replaced with `true` twice, and `&&` replaced with `||`.

- `main`'s list held `[vitest:concurrent] … a feature file whose test file implements none of its scenarios` as their killer
- A pre-push run timed out three mutants in round 1, and its rewritten list no longer held that killer
- The next run's round 1 missed all three. Rounds 2 and 3 ran the whole `mocha:serial` and `wdio:parallel` suites for nothing, and round 4 killed them on `vitest:concurrent`
- Round 1 over line 285 with the list that lacked the killer misses every time: at Stryker's default concurrency, at concurrency 1, and with a fresh Mocha process per mutant run
- With `… All scenarios under a rule implemented` listed as a killer, round 1 kills all three, 2 runs in 2

An earlier run missed the `true` mutant on the same line, with a listed killer that reportedly ran against it. This cause does not explain that record, so watch for a recurrence with a killer listed.

A miss costs a run its later rounds, never its result.

**Fix:** for each mutant a run detects without naming a killer, keep the previous list's killers among its `coveredBy` tests, which Stryker reports for a timeout too. It is a change to the gate's behaviour, so it goes through `adapters/mutation-gate/`'s design doc, `mutation-gate.feature` and suite.

**Done when** a run that times out a mutant keeps the killer its list held for it, so the next run's round 1 kills it.

## Thens whose assertions cannot fail

Some Thens are asserted more loosely than they read, so a regression would pass:

- **"And no tests are executed"**, in the configuration, requirements set, binding validation and tag filtering startup failures. The specs check only that `runTests` rejects. Only `supported-runners.spec.ts` asserts the trace is empty.
- **The gherkin error messages.** Each Then quotes the whole message, but most specs use chai's `.to.throw('…')`, a substring match. A message that gained a file path would still pass, though the feature's Notes claim no error names it.
- **"registers one suite for that variant"**, in the runner-variant interface's variant list scenarios that name a variant twice. The spec's own comment concedes the second import is cached and leaves no verdict.

**Done when** each Then is asserted as it reads, or reworded to what its test can observe.

## The HTML report's Status menu highlight is read from a test hook

[`filtering-by-status.feature`](../../tools/html-report/requirements/filtering-by-status.feature) claims the bar's *Status* menu is highlighted while any status is selected. A highlight is visual and has no native attribute, so the UI model reads a `data-filtered` attribute on the menu's button, which the page's CSS also styles from. A page that set the attribute and styled nothing from it would pass, and a reader using a screen reader gets no sign the page is filtered.

Approaches to explore:

- An accessible signal the model reads instead, such as the button's accessible name or description changing while the page is filtered
- Comparing the button's computed style with and without a selection
- The visual suite the design's Out of Scope defers

**Done when** the highlight is asserted from something a reader perceives, or the testing guide records why the hook is enough.

## The tools suite's fixtures lean on core's test support

The HTML report's fixture projects load core's fixture support by relative path: `setup.ts`, `config.ts`, the Mocha relay, `dieNow` and `outlastingHook`, from `core/tests/acceptance/fixtures/support/`. Those recipes are what every project that launches Exempla needs, and a copy would drift from the subtle ones. But a change made for core's suite can now break the tools suite, and the lint boundaries that keep the adapters sub-modules' tests apart do not cover it.

**Done when** the fixture support every module's projects load lives where no one module's suite owns it, and a lint rule stops any module's tests importing from another module's `tests/`.
