import type { InstrumenterContext } from '@stryker-mutator/api/core';

const namespace = (globalThis as { __stryker__?: InstrumenterContext }).__stryker__ ??= {};

const cover = (mutant: string): void => {
    const coverage = namespace.mutantCoverage ??= { static: {}, perTest: {} };
    const counters = namespace.currentTestId
        ? coverage.perTest[namespace.currentTestId] ??= {}
        : coverage.static;

    counters[mutant] = (counters[mutant] ?? 0) + 1;
};

cover('mutant-at-load');

throw new Error('the fixture refuses to load after recording coverage');
