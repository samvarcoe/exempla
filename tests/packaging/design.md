# The Support Matrix

## Motivation

Exempla is a plugin for the team's own test runner, and the README trades on what that buys: every option, reporter and integration of that runner still works. A project brings its own operating system, Node version and runner version to that promise. Every other suite in this repository drives each runner on one OS, one Node version and one runner major. So nothing exercises a project pinned at a peer floor, a run on a second operating system, or Node at the engines floor. Without more, "supported" is an assumption.

The support claim is documentation, and Exempla holds its documentation to one bar: agreement with reality is enforced, not assumed. So the claim is enumerated, in the README's [supported environments](../../README.md#supported-environments): which runners, which runner majors, which Node versions, which operating systems. Every context in it is exercised against a packed release before the release ships. The CI jobs that do so are in the [Testing Guide](../README.md#the-support-matrix).

## Story: The support claim is exercised

As a contributor, I want every context in the support matrix exercised before a release ships, so that "supported" is a tested claim rather than an assumption

### Acceptance Criteria

- AC1: Every cell of the support matrix is exercised against a packed release at least once before it ships
- AC2: An execution record is identical in shape and content whichever OS produced it
- AC3: Every pull request exercises a representative slice of the support matrix

### Specifications

| Requirement | Test |
|---|---|
| none: the packaging suite and the release workflow are the executable evidence | [`artefact.spec.ts`](artefact.spec.ts), [`example.spec.ts`](example.spec.ts) |

## Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| The target roster excludes Jest | Jest is not a candidate runner | Jest's default test runner has no sanctioned mid-test skip, so it cannot meet the driver contract's capability floor ([driver](../../adapters/driver/design.md)), and its ESM support is experimental against an ESM-only package. Vitest, its community successor, is a supported runner |
| Runners are optional peers | Mocha, `@types/mocha`, Vitest, `@playwright/test`, `@wdio/mocha-framework` and `expect-webdriverio` are peer dependencies marked optional | A project uses one runner, so a required peer would install a runner it never uses. An optional peer is still validated when present: an out-of-range runner fails the install with `ERESOLVE`. Cost: installing Exempla does not install the runner, so each runner's guide lists it |
| Floors type-check without `skipLibCheck` | A runner's floor is the earliest release whose own declarations compile without `skipLibCheck` | A project pinned at the floor then type-checks against Exempla's declarations under the recommended settings. Rejected: an earlier floor with `skipLibCheck` in the example, which blinds the type-check to defects in every library's declarations, Exempla's included |
| The claimed operating systems exclude Windows | Linux and macOS are claimed; Windows is not | No suite has run on Windows, so a Windows claim would rest on the installed example alone. macOS is a primary platform for the project's testers. Rejected: claiming Windows on the packaging grid alone, which leaves the driver, the harness and core unexercised there. Cost: a team on Windows runs Exempla untested |
| Node floor | `>=24.22.1`, with no loader dependency | WebdriverIO's packages declare no earlier Node 24, so it is the earliest release every supported runner accepts. It ships npm 11, which resolves the runners' peer sets where npm 10 crashes. Rejected: Node 22, which leaves support within months of the first release and ships npm 10. Cost: a project on Node 22 cannot adopt Exempla until it upgrades, and a TypeScript test file must be one Node can strip ([Mocha CLI guide](../../docs/guides/mocha.md#packages)) |
| Range boundaries exercised | Every declared range runs at its floor and its latest at release | npm lets a project pinned at a floor install cleanly, so the floor is a claim and must work. Rejected: a manual floor check at publication, which decays the day after it runs. Rejected: floors documented as untested, which lowers the bar that "supported" means tested |
| Support matrix shape | A job matrix per runner: its full cross-product at release, a thin slice on pull requests, and every runner variant inside each job | The full cost lands on releases (AC1, AC3). One job per context pays its install once, and a failure names its runner. Rejected: one job matrix crossing every runner's versions, which multiplies the release jobs. Cost: every job packs, installs and type-checks every runner's project, since the artefact suite belongs to the tarball |

## Out of Scope

- Jest, until its default runner offers a sanctioned mid-test skip.
- Windows, until the suites and the packaging grid run there: [Windows support](../../backlog/issues/windows-support.md).
- Runners beyond the supported ones: a runner joins the claim with its own harness, evidence reporter and example project, and its row in the support matrix follows.
- Client libraries driven from inside scenarios (`webdriverio`'s `remote()`, a browser automation client): no runner is involved and no claim is made.
- Mocha's tdd and qunit interfaces: the Mocha driver registers through the bdd globals.
