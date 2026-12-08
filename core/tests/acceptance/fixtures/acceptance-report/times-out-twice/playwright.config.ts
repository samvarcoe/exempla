import { defineConfig } from '@playwright/test';
// Playwright loads its configuration in every process before any test file. Setup loads first, so the
// run opens under its clock and console level.
import '../../support/setup.ts';
import '#exempla/playwright';

export default defineConfig({
    retries: 1,
    timeout: 200,
});
