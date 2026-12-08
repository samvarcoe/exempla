# Runner tooling: guard every claimed runner against drift and order dependence

*Settled while integrating the runners. Every runner is now integrated, so it can be built against the whole roster.*

## Commitments

Each is settled but not yet delivered. **Protected by** is what holds the ground until it lands.

| Commitment | Why | Protected by |
|---|---|---|
| A randomised-order conformance leg proves scenario independence at run time | Recorded in the [execution record](../../core/design/execution-record.md) decisions, *Order independence discharged by the write contract*, and the [driver](../../adapters/driver/design.md) Runner-Neutral Specification | the write contract (stamps, not positions), proved on the parallel leg |
| A scheduled canary: weekly, non-blocking conformance and packaging runs against each claimed runner's `latest`, and its `next` or `rc` dist-tag where one exists | Turns a framework change in a minor release from a release-time surprise into an early warning, and lets the release grid stay lean because breadth over time moves to the canary | the release grid exercises declared ranges at their boundaries |
| An assumptions ledger per driver: every framework coupling the driver relies on without documentation, mapped to the conformance or characterisation fixture that exercises it | A runner major then comes with a checklist instead of a fresh spike | the conformance suite is the churn detector |

## Starting points

- **The coupling inventory.** Each driver's framework surfaces, with their standing (documented, undocumented but stable, or only observed) and churn record. Read them from the drivers as built.
- **The failure scenarios.** Place a fault in each phase of a run, and record what every runner variant delivers to core. The fault set seeds the characterisation fixtures the ledger maps to.

## Moving edges to watch

Changes upstream that would move a ledger entry:

- WebdriverIO's v10 plans, and its single-process parallelism work
- Mocha's v13 hook-failure accounting items, which change how Mocha stops the tests after a failing hook
- Playwright's worker semantics, revisited yearly

## Done when

Each commitment is delivered: the randomised-order leg runs in CI, the canary runs on a schedule, and each driver has its ledger.
