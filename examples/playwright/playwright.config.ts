import { defineConfig } from '@playwright/test';
import { site } from '#site';

// Playwright loads this file in every process before any test file. Per-process setup comes
// first, then Exempla's entry point, which opens the run in the main process.
import './setup.ts';
import 'exempla/playwright';

export default defineConfig({
    testDir: 'tests',
    use: { baseURL: site },
});
