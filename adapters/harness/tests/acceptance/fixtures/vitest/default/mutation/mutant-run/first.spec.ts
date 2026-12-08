import type { InstrumenterContext } from '@stryker-mutator/api/core';
import { describe, it } from 'vitest';

const namespace = (globalThis as { __stryker__?: InstrumenterContext }).__stryker__ ??= {};
const mutant = process.env.__STRYKER_ACTIVE_MUTANT__ ?? 'unset';
const limit = namespace.hitLimit ?? 'unset';

// Hits count only against a count the namespace already holds, as in Stryker's instrumented code (9.6.1).
const hit = (): void => {
    if (namespace.hitCount !== undefined) {
        namespace.hitCount++;
    }
};

describe('First file', () => {
    it(`mutant: ${mutant}, limit: ${limit}`, () => {
        hit();
        hit();
        hit();
    });
});
