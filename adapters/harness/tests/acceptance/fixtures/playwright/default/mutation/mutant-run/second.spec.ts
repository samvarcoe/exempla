import type { InstrumenterContext } from '@stryker-mutator/api/core';
import { test } from '@playwright/test';

// The first file's twin, with four hits to its three so the spec reads a sum, not a count of files.
const namespace = (globalThis as { __stryker__?: InstrumenterContext }).__stryker__ ??= {};
const mutant = process.env.__STRYKER_ACTIVE_MUTANT__ ?? 'unset';
const limit = namespace.hitLimit ?? 'unset';

const hit = (): void => {
    if (namespace.hitCount !== undefined) {
        namespace.hitCount++;
    }
};

test.describe('Second file', () => {
    test(`mutant: ${mutant}, limit: ${limit}`, () => {
        hit();
        hit();
        hit();
        hit();
    });
});
