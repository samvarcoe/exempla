# Tools

What builds on core's public contracts. A tool reads only what a consumer could, and core never imports from `tools`. The HTML report is the module's one tool.

```
tools/
├── .mocharc.json              the suite's own wiring, one run across every tool
└── <tool>/
    ├── design.md              why the tool takes its shape
    ├── requirements/          its feature files
    ├── src/                   its implementation; index.ts is the entry point
    └── tests/acceptance/      specs/ mirroring the feature files, fixtures/ and support/
```

One suite covers every tool: `npm run tools:tests:acceptance`, narrowed by runner variant as every suite is (see the [Testing guide](../tests/README.md#commands)).

## HTML report

`tools/html-report/src` renders an `AcceptanceReport` as one page. The contract is the [HTML report reference](../docs/reference/html-report.md), and the [design](./html-report/design.md) gives the why.

| File | Renders |
|---|---|
| `index.ts` | The document: the bar, the run, then each feature |
| `run.ts` | The bar, and the run's details, counts and logs |
| `specification.ts` | Features, rules, scenarios and examples, with their anchors |
| `details.ts` | An entry's details and their icon, and what stopped a claim |
| `folding.ts` | The folding controls, the page's and a feature's |
| `filter.ts` | The statuses the run's scenarios have, with their counts; the *Status* menu; the notice when nothing matches |
| `markup.ts`, `status.ts`, `icons.ts` | Escaping, instants and durations; statuses; the icons |
| `styles.ts`, `script.ts` | The page's inline CSS and its one script |

The package exports the tool as `exempla/html-report`, shipping `src/` compiled and as source.

**Convention: a tool's source imports core by relative path to `core/src/index.ts`, never through the `#exempla` alias.** The alias points at core's TypeScript sources, so shipped declarations that used it would send a consumer's compiler into those sources instead of core's declarations. Lint refuses any other path into core, so a tool reads only the public root.

**Convention: the page leans on HTML and CSS, and script does only what they cannot.** The inline script is not mutation-tested, and only a browser exercises it.

**Gotcha: no spec checks where the information icon, the link beside a name and a feature's folding controls sit.** Each is placed by CSS anchor positioning onto a place its entry's line keeps for it. Placement was checked by eye on Chromium 153, Firefox 155 and WebKit 26.6. A change to a line's layout needs a look on each engine, in both colour schemes.

## The HTML report's suite

The specs run on Mocha, through the runner-variant interface. Each drives the page with the Playwright library on Chromium, Firefox and WebKit. Every page renders from a real record: each scenario launches a run on every runner variant and renders its report in process ([*Specified over real records*](../core/design/acceptance-report.md#design-decisions)).

- **Situations.** Each scenario launches one situation, a directory of fixtures in its project: `requirements/<situation>/` beside `tests/<situation>/`. The run declares that directory alone as its specification, so the page holds only the features the scenario is about. `launchSituation` in `support/launch.ts` does the launch.
- **Engines.** A test launches and renders once, then opens the page on each engine in turn through `onEveryEngine`. A failure names its engine. Browsers launch once per spec file, and `ENGINES=chromium,firefox` narrows the set.
- **The UI model is the page's contract with the specs.** It mirrors the page: each entry exposes its fields, and each field carries its own `should…` assertions. It finds features, rules and scenarios by their headings, and every other part by a `data-id` that names its kind, such as `execution-start`, so no entry reads a part nested inside it. It reads the page's formats in one place, such as `2026-04-13 10:00:00.000 UTC`, `10:00:00.051` and `5.01 s`, each checked against the whole value its `datetime` or `value` carries. Change the page and the model together.
- **Fixture support is core's.** The projects load `setup.ts`, `config.ts`, the Mocha relay, `dieNow`, `outlastingHook` and `attemptOf` from `core/tests/acceptance/fixtures/support/`.
- **A fixture that ticks the fake clock binds one test per file.** A file's tests share their process's clock, and run concurrently on `vitest:concurrent`.
