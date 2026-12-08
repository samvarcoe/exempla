import * as fs from 'node:fs';
import type { InstrumenterContext } from '@stryker-mutator/api/core';
import { describe, it } from 'vitest';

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

describe('First file', () => {
    it(`test in progress: ${testInProgress}`, () => {
        cover('mutant-in-test');
    });
});
