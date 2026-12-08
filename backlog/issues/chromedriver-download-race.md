# Chromedriver downloads race after a Chrome update

*Raised 2026-11-30, when a local Chrome update broke every WebdriverIO suite.*

## Symptom

The first local run after Chrome updated to 158 failed 105 of the adapters suite's 125 wdio tests, in the launcher, before any worker started:

```
Failed downloading chromedriver v158.0.8127.38 using {"cacheDir":"$TMPDIR", ...}: All providers failed
  - DefaultProvider: The browser folder ($TMPDIR/chromedriver/mac_arm-158.0.8127.38) exists but the executable (...) is missing
```

The folder was left empty, and every later run failed the same way. Removing the folder and running one launch on its own repopulated the cache, and the suite then passed.

## What is known

- The launcher installs the chromedriver that matches the installed Chrome even under the stub protocol, into a cache shared by every launch in `os.tmpdir()`
- The harness starts a launcher per scenario, and a Mocha parallel run starts several at once. After a Chrome update each finds no matching driver, so several download into the same folder concurrently
- One interrupted or overlapping extraction leaves a folder that later launches take as an installation, so the failure persists until someone removes it by hand
- It was seen on WebdriverIO 9.32.0. 9.33.1's `@wdio/utils` reworks the install: it unzips with the OS tool, removes partial output on failure and retries once. Whether that survives concurrent launchers is untested

CI's runners start with an empty cache, so the same race could strike a CI run, though none has been seen.

## To find out

- Whether 9.33.1 still leaves an empty folder when several launchers download together
- Which fix fits: install the driver once before the suites, pin the cache to a per-run or repository directory ([disk hygiene](./disk-hygiene.md) pins tool caches), or stop the launcher installing a driver the stub protocol never uses

## Done when

A Chrome update cannot break a suite run, locally or in CI, and no run needs a cache folder removed by hand.
