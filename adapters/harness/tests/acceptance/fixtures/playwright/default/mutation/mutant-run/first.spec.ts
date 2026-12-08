import type { InstrumenterContext } from '@stryker-mutator/api/core';
import { test } from '@playwright/test';

const namespace = (globalThis as { __stryker__?: InstrumenterContext }).__stryker__ ??= {};
const mutant = process.env.__STRYKER_ACTIVE_MUTANT__ ?? 'unset';
const limit = namespace.hitLimit ?? 'unset';

// Hits count only against a count the namespace already holds, as in Stryker's instrumented code (9.6.1).
const hit = (): void => {
    if (namespace.hitCount !== undefined) {
        namespace.hitCount++;
    }
};

test.describe('First file', () => {
    test(`mutant: ${mutant}, limit: ${limit}`, () => {
        hit();
        hit();
        hit();
    });
});
