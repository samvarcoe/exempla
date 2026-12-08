# The suites fill the disk

## Symptom

On 2026-10-06 a core acceptance run failed with `ENOSPC`: 135 MiB free on a 460 GiB disk. About 72 GB was test debris, all of it regenerable, built up over a few weeks of ordinary runs.

## Causes

| Source | Size | Cause |
|---|---|---|
| System temp (`$TMPDIR`) | 37 GB, about 161,000 directories | Vitest 5.0.2 writes transformed modules to `os.tmpdir()/<nanoid>/ssr/` and never removes the core instance's directory on close (`_tmpDir` in `vitest/dist/chunks/index.*.js`; only the project's `tmpDir` is cleared). The harness launches a Vitest process per scenario, so a full run leaves thousands. macOS clears this folder only on reboot. |
| System temp, our own | small | Specs that create a temp directory and never remove it (below). The `hosts-*` directories came from earlier versions of the suites. |
| `.stryker-tmp/` | 18 GB | Stryker's default `cleanTempDir: true` removes a sandbox only after a successful run. Every failed or aborted run leaves a copy of the repository. |
| `.tmp/compile-cache/suites` | 17 GB | Node never evicts its compile cache. Every source change adds entries, and a mass rename makes every cached path stale at once. |

Specs that leak a temp directory:
- `adapters/harness/tests/acceptance/specs/harness.spec.ts` (`adapters-marker-`)
- `adapters/harness/tests/acceptance/specs/mutation-bridge.spec.ts` (`adapters-loads-`, `adapters-marker-`)
- `adapters/runner-variants/tests/acceptance/specs/runner-variant-interface.spec.ts` (`runner-variants-loads-`)
- `utils/logger/tests/acceptance/specs/*.spec.ts` (`exempla-`)

## Decisions

| Decision | Choice |
|---|---|
| Where a suite's temp files go | A directory of the run's own under `.tmp/os/`, removed when the run ends. Debris from any runner or spec goes with it, so no fix depends on a tool behaving. |
| Persistent tool caches | Pinned outside the per-run directory, so containment costs no speed. |
| Process | A chore on its own branch off `main`, not a feature. |

## Plan

### Per-run temp directory

- A shared Mocha global fixture (`mochaGlobalSetup` / `mochaGlobalTeardown`) sets `process.env.TMPDIR` to a fresh `.tmp/os/<suite>-<pid>` and removes it at teardown. Each module's `.mocharc.json` requires it.
- Runners inherit it: `launcherEnvironment()` (`adapters/harness/src/runner-process.ts`) passes the launcher's environment through.
- Set `TMPDIR` before anything calls `os.tmpdir()`. Node reads the variable on each call, so a global setup is early enough for the specs and every runner.
- Parallel Mocha workers are forked after global setup, so they inherit the same directory.

### Persistent caches

- WebdriverIO keeps chromedriver in `os.tmpdir()` unless told otherwise. Set `WEBDRIVER_CACHE_DIR` to `.tmp/webdriver` in the same fixture, or a run downloads chromedriver every time.
- Check what else reads its cache from temp and earns its keep: Playwright's transform cache (`playwright-transform-cache-<uid>`), Node's `node-compile-cache` default. Pin only what measurably speeds a run.

### Stryker

- `"cleanTempDir": "always"` in `core/stryker.config.json`, `adapters/stryker.config.json`, `utils/stryker.config.json` and the bridge's `adapters/harness/tests/e2e/mutation-bridge/stryker.config.json`.

### Compile cache

- The acceptance scripts clear `.tmp/compile-cache/suites` when it exceeds a cap (about 2 GB) before setting `NODE_COMPILE_CACHE`. A small script beside the fixture, so the cap has one home.

### Our own specs

- An `afterEach` removal wherever a spec creates a temp directory (list above). Redundant once the per-run directory lands, but it keeps each spec self-contained.

### Upstream

- Report the Vitest leak: the core instance's `_tmpDir` is never removed on close.

### Docs

- `tests/README.md`: the per-run temp directory and the compile cache cap, beside the existing compile cache convention.

## Caveats

- **A killed run still leaves its directory.** The next run's setup could sweep `.tmp/os/` entries whose pid is no longer alive.
- **The performance suite is a script**, not a Mocha run (`tests/performance/performance.ts`). It needs the same setup called directly, or it keeps leaking Vitest directories. The packaging and binding suites run on Mocha, so their configurations require the fixture like the modules do.
- **CI runners are fresh**, so this matters locally and on any long-lived runner.

## Open questions

- Should `npm run clean` also clear `.tmp/os/`, `.stryker-tmp/` and the compile caches, as one escape hatch?
