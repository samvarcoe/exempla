# The Example Project

## Motivation

Exempla's pitch is that documentation and reality cannot drift: the specification is executable, so a green run proves the documentation still describes what happens. The project's own documentation is held to the same bar, and hand-written snippets cannot meet it alone. Without a maintained consumer project, four gaps open:

- **A prospective user has nowhere to see Exempla whole.** Snippets show one feature at a time against an imagined application. Evaluating the tool means assembling the setup from prose, and the first real run is the reader's own experiment.
- **A tester has no suite to model their own on.** Snippets show the API, not how a suite on their runner is built: how each test gets a clean start, how setup reaches its preconditions, what a browser test does with the page it is given. A tester copies what they see, and a pattern that works in a snippet can fail in a suite running in parallel.
- **Documentation examples are claims without tests.** A quickstart that is never executed rots as the API moves, and nothing surfaces the rot until a reader hits it.
- **Releases would ship on faith.** Every other suite imports Exempla from `core/src/`, so only a consumer installing a packed release exercises the `exports` map, the shipped declarations, and the documented setup. The packaging suite needs a real project to drive.

The example project closes all four with one artefact: complete, runnable consumer projects under [`examples/`](./), one per runner, that demonstrate Exempla, model a suite worth copying, ground the documentation and serve as the packaging fixture. Adopting Exempla means adopting a way of working, so the example also models the requirements craft the tool supports. Its feature files meet the same standard as the project's own.

## Story: A demonstration users can run

As a tester new to Exempla, I want a complete, runnable consumer project, so that I can see Exempla and its recommended setup working before adopting it

### Acceptance Criteria

- AC1: Every demonstrable feature of Exempla appears in a realistic usage
- AC2: The default run is green: every executed test passes, and only the declared skip and the unimplemented scenario show as not run
- AC3: Every broken status Exempla distinguishes can be produced on demand, without the default run misbehaving
- AC4: The top-level README's example code is drawn from this project
- AC5: The feature files model the project's requirements craft
- AC6: Each supported runner has a project of its own. Every project holds the same feature files and Exempla configuration, and projects that test at the same level hold the same system under test
- AC7: The broken run swaps in a faulty system under test. Neither the specs nor the system under test know which run they are in

### Notes

- "Demonstrable" means the feature can appear in a run that completes. Features that stop the run at load time are excluded: binding validation errors, and a missing or invalid configuration file. The acceptance suite and the troubleshooting page cover them.
- User-facing guidance (layout, commands, the statuses it shows) lives in the [example README](README.md).

### Specifications

| Requirement | Test |
|---|---|
| none: see "No feature file" in Design Decisions | [`example.spec.ts`](../tests/packaging/example.spec.ts) |

## Story: Patterns worth copying

As a tester, I want the example's specs written as a good suite on my runner is written, so that the patterns I copy into my own suite hold under every execution mode

### Acceptance Criteria

- AC1: Each project exercises its system the way its runner's users do: the Mocha and Vitest projects call a library, and the Playwright and WebdriverIO projects drive a page in a real browser
- AC2: Every test is safe under every execution mode its runner offers, by construction rather than by timing or its author's care
- AC3: Every precondition is reached through the system's own behaviour, and verified before the behaviour under test begins
- AC4: Every check sits in a scenario's test, so every failure is attributed to a scenario
- AC5: Each project uses its runner's native arguments and assertion library wherever a native test would
- AC6: Every assertion states what it expected

### Notes

- The execution modes are the ones each runner's guide lists.
- The packaging suite holds AC2 by running each project in every execution mode. Review holds the rest.

### Specifications

| Requirement | Test |
|---|---|
| none: see "No feature file" in Design Decisions | [`example.spec.ts`](../tests/packaging/example.spec.ts) |

## Story: The canonical consumer fixture

As a contributor, I want every release driven through the example as a consumer, so that the documented setup is validated before it ships

### Acceptance Criteria

- AC1: The packaging suite installs each packed release into a copy of each runner's project and drives it without registry auth
- AC2: The acceptance report of every run configuration is pinned, one status per scenario, and holds on every runner's project in every execution mode its runner offers
- AC3: Each runner's project type-checks against the shipped declarations under the recommended compiler settings
- AC4: Each run's exit code is the runner's own: zero for the green configurations, non-zero for the broken one
- AC5: Every project's copy of the feature files and Exempla configuration is identical to the others
- AC6: Each runner's project lints clean under its own configuration
- AC7: The default and broken runs each render as the HTML report through the installed package

### Notes

- The run configurations are the three the [example README](README.md) documents: the default run, the broken run and the tag-filtered run.
- Contributor guidance (the pinning discipline, driving the working tree through the example) lives in the [Testing Guide](../tests/README.md#the-example-contract).

### Specifications

| Requirement | Test |
|---|---|
| none: see "No feature file" in Design Decisions | [`artefact.spec.ts`](../tests/packaging/artefact.spec.ts), [`example.spec.ts`](../tests/packaging/example.spec.ts) |

## Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| No feature file | The packaging suite is the example's executable specification | The example's Gherkin specifies the fictional application, not the project; the project's own commitments are this document's AC. Rejected: a feature file for those AC. It would be a third mirrored artefact on a fixture whose example, assertions and README already move together, and its install-and-inspect checks read poorly as behaviour |
| One project per runner | Each supported runner has a complete project of its own (AC6) | A prospective user copies one project whole and gets exactly their runner's setup. Rejected: one project carrying every runner's configuration, which a user copies with dead wiring and which cannot show that a runner's setup stands alone. Cost: shared files are copied by hand into each project |
| A test level per pair | The library pair, Mocha and Vitest, tests an auth service library. The page pair, Playwright and WebdriverIO, tests a sign-in page | Each runner is shown at the level its users test at, so a Playwright tester copies a test that drives a page. Rejected: one system at one level for all four, which leaves the browser runners' native arguments idle, or a system per runner, which loses the shared status pattern. Cost: two systems under test |
| A green default run | Every executed test passes; only the declared skip and the unimplemented scenario are not run (AC2) | A reader's first run should build confidence, and a project that fails by design trains readers to ignore red. The two tests that are not run stay because they are honest, and the README explains them |
| The declared skip is missing infrastructure | The identity provider scenario is declared unmet when the test environment configures no identity provider | Test environments differ in the infrastructure they provide, which is the commonest honest reason to skip, and the system carries no flag for the demonstration. Rejected: a capability the system reports absent, which is an unimplemented feature dressed as a skip. Cost: the sign-in behind `given.met()` never runs in the example's own runs, so only the type-check holds it |
| The broken run swaps the system under test | A faulty version replaces the working one whole, behind one switch (AC7) | The specs and the system then read as a real suite and a real application, with no demonstration machinery in either. Each broken status arises as a real regression would produce it. Rejected: a toggle the application reads, which threads the demonstration through the code a tester studies. Cost: two versions of each system, kept in step by hand |
| Two faults, not one | An off-by-one lockout in the system, and a mail catcher that fails to start | The lockout yields `failed` and `blocked` from one regression, through where each scenario meets it. `inconclusive` means the environment failed, so its fault is the environment's. Rejected: a single outage reaching every status, which needs the fault to touch setup in one scenario and an assertion in another, so the system bends to fit the demonstration |
| An import condition is the switch | `package.json` maps each versioned module under a `broken` condition, which each runner's script turns on | A tester sees the versions in one place, and no spec or configuration reads a variable to choose one. Rejected: a variable read in each runner's configuration, which needs a different construct per runner, and a resolution hook on Playwright. Cost: each runner turns the condition on its own way |
| The mail catcher ships in each version | Each version carries the catcher beside the system, and one switch selects both | The catcher runs in the test process, out of reach of the page pair's base URL, so a version that holds both keeps one switch on all four projects. Rejected: a second switch for the catcher, which a tester must set in step with the first |
| The page pair's switch goes through npm | `test:broken` sets `NODE_OPTIONS` through npm's `node-options` config | npm runs scripts under `cmd.exe` on Windows, where a leading variable assignment fails, and its own config sets the variable on every OS. Rejected: `cross-env`, a dependency in both page projects for one script |
| The page loads from `file://` | The browser runners open the page from disk, and the page reaches the mail catcher on `localhost` | The page then needs no server of its own, so the only server a project starts is the one the email rule's hook owns. Rejected: serving the page over HTTP, which adds a second server and its startup wiring to every browser project. Cost: the page cannot be split into modules |
| Feature files shared across levels | One set of feature files binds at either level | The requirement is the same whichever level checks it, which is the claim executable specifications make. One status pattern then pins all four projects. Rejected: feature files per pair, worded for each interface. Cost: steps cannot name an interface's controls |
| A real mail catcher | A small server the system sends its mail to, started in the email rule's `before` hook | Every project then models starting test infrastructure in a hook and reading what the system sent through it. Its failure makes `inconclusive` a real status. Rejected: an in-process outbox, which nothing has to start. Rejected: a server the system needs to sign in, whose failure would reach every scenario, not one rule |
| Isolation by construction | Each test gets its own library instance or browser page, and its own inbox | A copied test is then safe under every execution mode without its author knowing why (AC2 of Patterns worth copying). Rejected: shared state with a unique user per test, which holds only while every author keeps to it |
| A WebdriverIO page is a new session | Each WebdriverIO test reloads the browser session in a `beforeEach` | The testrunner shares one session across a spec file, and a reload is the command its users reach for to start clean. Rejected: a new tab per test, which shares storage with the last, or a protocol-level browser context per test, cheaper but plumbing a tester would copy without reading. Cost: a new browser session per test |
| Setup through the system | Preconditions are reached through the system's behaviour and verified before `given.met()` | A test then checks the starting point it claims, and a broken precondition reads `blocked` because the system broke it. Rejected: setting state directly, which is faster but tests a state the system may never reach |
| The Background is a function | A plain function each test function calls | Its work is part of each scenario's Given, so a failure blocks the scenario it serves. Rejected: a `beforeEach`, where a failure leaves the scenario `inconclusive` with no execution, and hides that the Background is a requirement |
| The runner's own assertions | Each project asserts with the library its runner's users reach for | A browser test then waits for the page as its runner intends, and a copied assertion works in the tester's suite. Rejected: one assertion library for all four, which pins one set of failure messages. Cost: each library words its failures its own way, so the pins hold only the stated expectation and the expected and received text |
| The session reload carries no span | WebdriverIO's per-test reload is the one hook whose work no span wraps | Every project then reports the same spans, so one pin holds all four. Rejected: a span around the reload, which puts spans on WebdriverIO's feature entries alone and splits the pin by runner. Cost: a WebdriverIO tester sees one hook without the span the others show |
| Specs are the runner's own | Each runner's specs bind the same scenarios and use their framework's API where a real consumer would | Orchestration lives in the runner's own hooks, with spans around their work, and the per-test context is the framework's own, so the example shows what a consumer of that runner writes. Rejected: portable specs registering hooks through a shared helper, which no consumer would write. Cost: a scenario's test is kept in step across the projects by hand |
| Two feature/spec pairs | A minimal pair for the README, and a pair that sweeps the surface | The minimal pair stays small enough to quote in the top-level README (AC4), and no fault touches it. The sweep carries the full surface. Two files are also the fewest that make parallel mode meaningful |
| Errors don't say which detail was wrong | Sign-in reports one error whichever credential was wrong, and registration one plain error for a registered address | Naming the wrong detail enables account enumeration, and the example models secure design as well as the API (AC5). Lockout is disclosed, because the user must understand it. Cost: a well-formed address that fails to register is, by elimination, a registered one. Rejected: emailing the owner instead, which puts mail into the minimal pair |
| The owner requests a reset link | Locking an account sends nothing; its owner asks for the link | Recovery works this way in real products. Mail then stays out of the lockout rule, so its scenarios never need the mail catcher and the off-by-one fault reads `failed` and `blocked`. Rejected: mailing a link on lock, which needs the mail catcher in the lockout rule |
| Messages are pinned | The feature files pin each user-facing message, and the library returns the text the page shows | A shared feature file cannot name a control, but it can pin text, and a backend that passes a user-facing message through is realistic. Rejected: naming only the facet, as in "told the account is locked", which passes a page showing the wrong text |
| The WebdriverIO project skips library checks | Its tsconfig sets `skipLibCheck`, as the [WebdriverIO guide](../docs/guides/webdriverio.md) recommends | Its specs drive the browser through WebdriverIO's typed globals, whose declarations fail a full library check. The other three projects still check Exempla's declarations whole. Rejected: a second type-check pass without it, over the files that leave the globals alone, which a tester copies as two configurations. Cost: this project checks Exempla's declarations only where its code uses them |
| Outside the repository's toolchain | Each project has its own `package.json`, `tsconfig.json` and lint configuration, outside the repository's build and lint | The example must look and behave like a real consumer, and its type-check must run against the shipped declarations (fixture AC3), not the repository's source. A copied project then carries its own standard with it |
| Copies checked against each other | The feature files and Exempla configuration must be identical across the projects, with no content stored (fixture AC5) | An edit to a shared file then fails until every copy carries it, and no golden copy needs updating. The systems under test are left to the status pins, which catch any drift in what they do. Rejected: the status pins alone, which miss a step's wording drifting between copies. Cost: the check guards only that the shared files are present and non-empty, so a file emptied everywhere still needs the status pins to notice |
| Packaging asserts on the acceptance report | One status per scenario from each run's report, plus the run's exit code (fixture AC2, AC4) | The report is what a consumer reads a run back through, and the exit code is what the runner reports for the whole run. Rejected: pinning the execution record and the runner's evidence, which the acceptance suites prove event by event. Cost: a defect only the record shows is caught there, not here |
| The page renders by its own script | Each project renders the HTML report with `npm run report`, a script shared by all four, run after any run | A tester sees the page come from the run they just made, by the code the reference page shows. Rejected: a `posttest` script, which npm skips when the run fails, so the broken run would never show its page |
| The report is read through the installed package | `acceptanceReport` loads from the installation in the example's directory | One call then exercises the root export, the shipped declarations and the reader's resolution in `dist`, over a shipped run's record. Rejected: importing the reader from `core/src/`, which leaves the shipped reader unexercised |
| Runs go through the project's scripts | The example suite launches each run as `npm test` or `npm run test:broken`, with the variant's flags appended | The suite then exercises the commands the example README documents, with a real browser behind the page pair. Rejected: extending `runTests` with runner arguments and a real browser, which every other suite would carry for one suite's sake. Cost: the harness's evidence goes unused, so the suite reads only the exit code and the record |
| Each runner variant is its own invocation | The artefact suite packs, installs and type-checks each runner's project once; the example suite runs one variant per invocation over that installation | The manifest, the installation and the type-check belong to the tarball on a runner, not to a variant, so the variants share them, and each variant is a command that can run alone. Rejected: a loop over the modes inside the spec, which runs every variant or none |
| README snippets kept in step by convention | The README's example pair and its README blocks change together ([Testing Guide](../tests/README.md#the-example-contract)) | The blocks change rarely, and only beside the example and its pinned assertions. Rejected: a checked binding, each block marked with its source and asserted verbatim, which needs tolerance for the package name and the README's tutorial comments. Cost: drift between the blocks and the example is caught in review |

## Source

- The projects: [`mocha/`](mocha/), [`vitest/`](vitest/), [`playwright/`](playwright/), [`wdio/`](wdio/)
- The packaging suites that drive them: [`tests/packaging/`](../tests/packaging/)

## Out of Scope

- A scaffold or template: the example is read and copied from, not generated from.
- A gate on the report: the runner's exit code is the run's verdict, and the report is read beside it ([the status and the exit code](../docs/reference/acceptance-report.md#the-status-and-the-exit-code)).
- Runners the support matrix does not claim: a runner gains its project when it joins the [support matrix](../tests/packaging/design.md).
- Recipes for each runner's wider surface, soft assertions among them: the [example cookbooks](../backlog/issues/example-cookbooks.md). Mocha has no soft assertions, so they would break the shared status pattern.
