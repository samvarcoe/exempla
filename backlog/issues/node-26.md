# Node 26: test it or say it is untested

*Raised 2026-12-08, when the Node floor moved to 24.22.1.*

## Problem

Exempla supports Node 24.22.1 and later, and `engines` admits every later line. Every suite, hook and CI job runs on Node 24. Node 26 is the current LTS line, so it is where a new project is most likely to start, and nothing here has run on it.

"Supported means tested" is the README's own standard. The claim holds for Node 24 alone.

## To find out

- Whether every suite passes on Node 26, on every runner variant.
- Whether each runner's floor accepts Node 26. WebdriverIO's packages require 26.12.1 or later within that line.
- Whether type stripping behaves the same on test files and fixtures.

## Done when

The packaging grid's Node axis includes 26 and is green, or the README's support table names the lines that are tested.
