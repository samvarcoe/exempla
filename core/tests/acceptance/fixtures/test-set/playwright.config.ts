import { defineConfig } from '@playwright/test';
// Playwright loads its configuration in every process before any test file. Setup loads first, so the
// run opens under its clock and console level.
import '../support/setup.ts';
import '#exempla/playwright';

// Covers the files outside the test set too, so the runner loads each one the spec names.
export default defineConfig({ testMatch: ['**/*.spec.ts', '**/*.test.ts', '**/*.SPEC.ts'] });
