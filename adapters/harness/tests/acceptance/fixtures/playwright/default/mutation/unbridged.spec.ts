import type { InstrumenterContext } from '@stryker-mutator/api/core';
import { test } from '@playwright/test';

const namespace = (globalThis as { __stryker__?: InstrumenterContext }).__stryker__;
const mutant = process.env.__STRYKER_ACTIVE_MUTANT__ ?? 'unset';
const limit = namespace?.hitLimit ?? 'unset';
const testInProgress = namespace?.currentTestId ?? 'unset';

test.describe('Unbridged run', () => {
    test(`mutant: ${mutant}, limit: ${limit}, test: ${testInProgress}`, () => {
    });
});
