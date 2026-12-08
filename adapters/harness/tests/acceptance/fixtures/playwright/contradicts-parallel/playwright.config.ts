import { defineConfig } from '@playwright/test';

// Contradicts the parallel mode on `workers` alone: the command line cannot turn `fullyParallel` off (1.63.0).
export default defineConfig({
    globalSetup: '../support/provide-settings.ts',
    workers: 1,
});
