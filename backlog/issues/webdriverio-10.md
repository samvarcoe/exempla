# WebdriverIO 10: decide the supported major

*Raised 2026-12-08, when the packages' `latest` tag was found to be 10.2.0.*

## Problem

Exempla supports WebdriverIO 9, from 9.33.1. WebdriverIO 10 is released, so an unpinned install of the testrunner's packages gives a new project a major Exempla has never run on. The [WebdriverIO guide](../../docs/guides/webdriverio.md#packages) pins `^9.33.1` in its install command to keep a new project on the supported one.

npm does not refuse the mismatch. A project that installs WebdriverIO 10 beside Exempla gets a tree outside the declared peer range, with no error.

## Leaning

Lift the floor to 10 and drop 9, provided 10 proves stable. A new library need not carry the previous major of a runner.

## Found so far

Run on 2026-12-08, with WebdriverIO 10.2.0 and `expect-webdriverio` 8.1.0 in place of 9.33.1 and 7.0.1:

- The project type-checks unchanged.
- The tools suite passes on both WebdriverIO variants.
- Core's suite fails 84 tests and the adapters' 4, all on a test file that throws as it loads. That is every binding validation refusal, and a span called during registration.
- The cause is one behaviour. When a spec file fails to load, WebdriverIO 10 retries it through an esbuild transform to CommonJS, and reports that attempt's error: `Unable to load spec files quite likely because they rely on \`browser\` object that is not fully initialized`. Exempla's own error, which names the offending test and the file to open, is no longer what the run prints.
- In this repository the retry itself fails, on a top-level `await` in the harness. What it does in a project with none is not yet known.

So 10 is not a version bump. The refusal message is Exempla's headline behaviour, and on 10 it is masked.

## To find out

- Whether Exempla's refusal still reaches the output in a consumer project on 10, and where. The example's broken version is the place to look.
- Whether the driver can stop the retry, or surface the first error through it.

- Whether the driver's read of held soft-assertion failures holds on `expect-webdriverio` 8. No soft-assertion scenario failed in the run above.
- Whether 10 still has the defects the guide documents for 9: a failed `expect.soft` in a native `it` or in a hook fails nothing.
- Whether 10's own declarations compile without `skipLibCheck`.
- How stable 10 is: its release cadence and open regressions since 10.0.0.

## Done when

The supported major is decided and tested on the packaging grid at its floor and its latest, the peer ranges and the guide's install command match it, and the guide's version-pinned findings are verified again on it.
