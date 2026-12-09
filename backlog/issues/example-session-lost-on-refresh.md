# The example's returning-user scenario loses its session on refresh

*Raised 2026-12-09, when the first release dry run and its pull requests failed packaging legs at random.*

## Symptom

In CI, the example's scenario *User returns with an active session* fails now and then. The test signs in, sees the account page, reloads, and the account heading is not there:

- **WebdriverIO**, `Expect $('h1=Your account') to be displayed`, received "not displayed": the parallel variant's broken-version run, on two macOS legs
- **Playwright**, `getByRole('heading', { name: 'Your account' })` not found in 5000ms: the serial variant's tag-filtered run, on an Ubuntu leg

Each failure turns one packaging leg red, so the release workflow's packaging grid rarely passes whole. Twenty local runs of the WebdriverIO example on macOS, eight under heavy CPU load, did not reproduce it.

Two more failures predate the packaging suite printing what the example's tests threw, so their causes are unknown: a WebdriverIO macOS leg read *Email address already registered* `blocked`, and a Playwright macOS leg's default run exited 1 under `fully-parallel`.

## What is known

- The page keeps its accounts and its session in `localStorage`, because Chrome keeps no cookies on `file://`
- Every test starts a browser session or page of its own, so no other test can clear the session
- It fails on both browser runners, on both operating systems, and in a serial variant. So it is not one runner's timing, and not load from parallel workers alone

## To find out

- Whether the session is missing from `localStorage` after the reload, or the page has it and renders late. Capturing the page's URL, storage and text when the assertion fails would tell
- Whether Chromium promises that a `localStorage` write is visible to the document a reload creates, on `file://`
- Whether the registration failure and the Playwright default-run failure share the cause

## Done when

The cause is known, and the full packaging grid passes on repeated runs without a rerun.
