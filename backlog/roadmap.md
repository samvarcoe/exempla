# Roadmap

## 1.0

| Issue | Why here |
|---|---|
| [Test scaffolding](./issues/test-scaffolding.md) | Generates a feature's mirrored test file, red to start: a tester's fastest route from a feature file to a running specification. Its CLI is a new contract, but an additive one, so it can follow the preview |
| [Test locations](./issues/test-locations.md) | Every scenario is attributed to Exempla's driver, so running a test by line, the editor integrations and code views miss the consumer's code. The fix settles one driver contract across every runner before 1.0 commits to it |
| [Custom fixtures](./issues/custom-fixtures.md) | Playwright projects can bind scenarios without it, keeping page objects and authentication outside fixtures; it is additive, so it can follow the preview |
| [Clock unit](./issues/clock-unit.md) | No status or order depends on it |
| [Runner tooling](./issues/runner-tooling.md) | Every runner is integrated, so it can be built against the whole roster |
| [WebdriverIO 10](./issues/webdriverio-10.md) | The supported major is no longer the one `npm install` gives a new project. 1.0 commits to the support claim, so it decides between 9, 10 or both |
| [Node 26](./issues/node-26.md) | Node 26 is the current LTS line and nothing has run on it. 1.0 commits to the support claim, so it either tests 26 or says it does not |
| [Windows support](./issues/windows-support.md) | 1.0 commits to the support claim, and the preview claims only Linux and macOS. The packaging scripts already fail under `cmd.exe` |

## Defects

Ordered by severity.

| Issue | What goes wrong |
|---|---|
| [Declared files' suffix check](./issues/declared-files-suffix-check.md) | The suffix check on declared files does nothing on Linux, so core's mutation run cannot reach its threshold there and the release workflow cannot pass |
| [Example session lost on refresh](./issues/example-session-lost-on-refresh.md) | The example's returning-user scenario fails at random in CI, on both browser runners, so the packaging grid rarely passes whole |
| [Minor implementation defects](./issues/minor-implementation-defects.md) | Error paths, release ordering, dependency ranges and small tidy-ups, bundled until one is picked up |

## Product

| Issue | What it is |
|---|---|
| [Expected failures](./issues/expected-failures.md) | Investigate and decide what `test.fail()` and Vitest's `fails`, `skip` and `todo` options mean for a scenario, where the report and the runner disagree today |
| [Multi-capability runs](./issues/multi-capability-runs.md) | Claim runs that execute each scenario once per WebdriverIO capability or Playwright project |
| [Agreement beyond retries](./issues/agreement-beyond-retries.md) | Claim the status of the execution mixes no retry produces, over real records from multi-capability runs |
| [Vitest default hook order](./issues/vitest-default-hook-order.md) | Run under Vitest's default hook order, so a project needs no `sequence.hooks: 'list'`. A spike decides whether the driver can place the test-ended hook |
| [Placeholder-only hooks](./issues/placeholder-only-hooks.md) | Find out whether a feature or rule of only placeholders runs its hooks, then claim the behaviour or rule it out |
| [Failure status gaps](./issues/failure-status-gaps.md) | Decide what the report claims for the failure phases no scenario pins |
| [Processes other than a test run](./issues/processes-other-than-a-test-run.md) | Support listing, dry runs, watch and UI modes, editor integrations and other runner commands, which can empty the record or append several runs to it. Each is cleaved off when it is ready for design |
| [Narrowed runs read inconclusive](./issues/narrowed-runs-read-inconclusive.md) | A title filter, `.only` or `--bail` reads the scenarios it passed over `inconclusive`, so a run that went as intended reports red |
| [Minor product gaps](./issues/minor-product-gaps.md) | Vitest `projects` not refused, tags on Examples sections ignored |
| [HTML report log level](./issues/html-report-log-level.md) | The page shows every log, Exempla's own `debug` entries included |
| [HTML report tag filter](./issues/html-report-tag-filter.md) | Narrows a page to one area of the specification, with its roll-ups and counts re-derived |
| [Default report path](./issues/default-report-path.md) | Consider letting `acceptanceReport()` with no path read the record the configuration names, so a script over the report need not repeat `executionRecordFile` |
| [Example cookbooks](./issues/example-cookbooks.md) | Each example project grows into recipes for its runner's surface, checked on the packed release |

### Ideas

| Issue | What it is |
|---|---|
| [Focus tag](./issues/focus-tag.md) | Run only what carries `@focus` |
| [Checked example values](./issues/checked-example-values.md) | Fail binding where an example field and the Examples column of the same name disagree |
| [Demonstrated coverage](./issues/demonstrated-coverage.md) | A field beside the status that says how much of the specification a run demonstrated |
| [Trace export](./issues/trace-export.md) | Export the report as OpenTelemetry traces |
| [Property-based scenarios](./issues/property-based-scenarios.md) | Seeded, replayable sampling of a scenario's domain, reported as one verdict |

## Implementation

| Issue | What it is |
|---|---|
| [Span cost](./issues/span-cost.md) | Find where a span's cost lives, measured on the performance suite's [worst-case load](../tests/performance/design.md), and what cutting it would cost the record |

## Documentation

| Issue | What it is |
|---|---|
| [Design doc revitalisation](./issues/design-doc-revitalisation.md) | Bring the adapters, utils and test-suite design docs up to one standard, with stories named for the four personas. Core's docs are reworked separately |
| [Core design doc reworks](./issues/core-design-doc-reworks.md) | Bring core's design docs up to the same standard, each reworked once in its final form |

## Testing

### Specification gaps

| Issue | What it is |
|---|---|
| [Runner parity twins](./issues/runner-parity-twins.md) | The promise that Exempla leaves the runner's verdicts and exit code unchanged has no executable specification, and three core scenarios restate the runner's hook order instead |
| [Type-level acceptance](./issues/type-level-acceptance.md) | The `types` subpath and native option types have no executable specification |
| [Soft assertion counterparts](./issues/soft-assertion-counterparts.md) | A failed soft assertion is claimed to count as a throw, and only one scenario shows it |
| [Test strategy in requirements](./issues/test-strategy-in-requirements.md) | Scenarios that state how their test detects a fault rather than the behaviour |
| [Snapshot scenarios by structure](./issues/snapshot-scenarios-by-structure.md) | Core's snapshot claims Gherkin content facet by facet, and its order under a membership Rule |
| [Cross-process scenarios](./issues/cross-process-scenarios.md) | No scenario varies which process loads which file, or keeps a session alive across reruns, so a claim that holds in one process can pass where it is false |

### Test infrastructure

| Issue | What it is |
|---|---|
| [HTML report mutation gate](./issues/html-report-mutation-gate.md) | The HTML report is the one shipped module with no mutation gate |
| [Performance gate reliability](./issues/performance-gate-reliability.md) | The performance gate is disabled because it fails unchanged code; `vitest:concurrent` measures past its tolerance on `main` |
| [Thorough performance run](./issues/thorough-performance-run.md) | The push gate catches only large regressions, on three runner variants |
| [Playwright performance gate](./issues/playwright-performance-gate.md) | No Playwright variant is gated, because the worst-case load is too slow on Playwright at the gated scale |
| [Disk hygiene](./issues/disk-hygiene.md) | The suites fill the disk |
| [Chromedriver download race](./issues/chromedriver-download-race.md) | A Chrome update can leave an empty chromedriver cache folder that fails every later wdio run |
| [One run per spec](./issues/one-run-per-spec.md) | Core's suite launches a runner for almost every scenario |
| [Packaging through the runner-variant interface](./issues/packaging-through-runner-variant-interface.md) | The packaging suite runs one variant per invocation |
| [Scoped fixture timeouts](./issues/scoped-fixture-timeouts.md) | Cut-short fixtures carry timeout headroom a per-function timeout would retire |
| [Suites on macOS](./issues/suites-on-macos.md) | In CI, only the packaging grid runs on macOS |
| [Verification cost](./issues/verification-cost.md) | The apparatus that verifies Exempla is several times its size and sets the pace of every change |
| [Minor testing gaps](./issues/minor-testing-gaps.md) | Mutation testing absent from PR CI, version-pinned wording, churning mutation test lists, test support shared across modules |

## Contested decisions

Settled decisions a review has challenged, each awaiting reaffirmation or reversal: [contested decisions](./contested-decisions.md).
