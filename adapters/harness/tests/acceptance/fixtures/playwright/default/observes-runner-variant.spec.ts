import { test } from '@playwright/test';
import { observedMode } from '../support/observed-mode.ts';

test.describe('Runner variant', () => {
    test(`mode: ${observedMode()}, VARIANT_RUNNER: ${process.env.VARIANT_RUNNER}, VARIANT_MODE: ${process.env.VARIANT_MODE}`, () => {
    });
});
