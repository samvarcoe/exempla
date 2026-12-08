import * as fs from 'node:fs';
import type { InstrumenterContext } from '@stryker-mutator/api/core';
import { test } from '@playwright/test';

// The first file's twin, covering its test's mutant twice so the spec reads a sum, not a count of files.
const namespace = (globalThis as { __stryker__?: InstrumenterContext }).__stryker__ ??= {};

const cover = (mutant: string): void => {
    const coverage = namespace.mutantCoverage ??= { static: {}, perTest: {} };
    const counters = namespace.currentTestId
        ? coverage.perTest[namespace.currentTestId] ??= {}
        : coverage.static;

    counters[mutant] = (counters[mutant] ?? 0) + 1;
};

const testInProgress = namespace.currentTestId ?? 'unset';

cover('mutant-at-load');

fs.appendFileSync(process.env.ADAPTERS_FIXTURE_LOADS!, 'loaded\n');

test.describe('Second file', () => {
    test(`test in progress: ${testInProgress}`, () => {
        cover('mutant-in-test');
        cover('mutant-in-test');
    });
});
