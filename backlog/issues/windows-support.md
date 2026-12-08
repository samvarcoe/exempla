# Support Windows

*Raised 2026-10-23, when Windows left the support claim ahead of the 0.9 preview.*

## Problem

Windows is outside the [supported environments](../../README.md#supported-environments), and the [support matrix design](../../tests/packaging/design.md#design-decisions) records why. Nothing exercises Exempla there:

- The acceptance and mutation suites run on Linux in CI and on macOS locally.
- The packaging grid runs on Linux and macOS.

## Known breaks

- **Packaging scripts.** The `tests:packaging:<runner>:<mode>` scripts in `package.json` set their variant with POSIX environment prefixes, for example `VARIANT_RUNNER=mocha VARIANT_MODE=serial npm run …`. npm runs scripts through `cmd.exe` on Windows, which cannot parse that syntax. `tests/packaging/install.ts` throws without `VARIANT_RUNNER`, so a Windows leg fails before installing anything. `shell: bash` on the workflow step would not help, because the prefix sits inside the npm script.

Options for the scripts:

- `cross-env` in each script.
- A small Node wrapper that sets the variables and spawns the run.
- `script-shell` set to bash for the packaging jobs.

## Promises a Windows leg must hold

The [execution record](../../docs/reference/execution-record.md) and [configuration](../../docs/reference/configuration.md) references promise forward slashes in paths on every platform. On Linux and macOS that holds trivially. Only a Windows leg tests it: the packaging suite's example run asserts the report's `featureFile` and `testFile` (`tests/packaging/example.spec.ts`).

## Scenarios a Windows leg should add

- **A test file whose directory differs from the test root only in case.** `tests/` and `Tests/` cannot coexist on macOS or a default Windows volume, so [`every-test-answers-to-a-requirement.feature`](../../core/requirements/binding-validation/every-test-answers-to-a-requirement.feature)'s case row puts the difference in the suffix (`tests/by-case.SPEC.ts`). A Windows directory with case sensitivity enabled can hold both, so a leg there can claim the directory case too.

## To find out

- Whether each module's suites pass on Windows as they stand: paths, process spawning and signals are the likely breaks.
- What Windows legs cost in CI time, across every runner variant.

## Done when

- The acceptance suites and the full packaging grid run on Windows in CI and pass.
- The testing guide records how a script sets its environment, so the next one stays portable.
- Windows rejoins the supported environments, and the support matrix design's decision row and Out of Scope entry are revised.
