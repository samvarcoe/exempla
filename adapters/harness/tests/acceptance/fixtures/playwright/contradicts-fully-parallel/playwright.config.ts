import { defineConfig } from '@playwright/test';

// Contradicts the fully-parallel mode on every setting a mode decides.
export default defineConfig({
    globalSetup: '../support/provide-settings.ts',
    workers: 1,
    fullyParallel: false,
});
