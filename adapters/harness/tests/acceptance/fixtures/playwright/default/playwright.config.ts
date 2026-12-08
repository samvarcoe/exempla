import { defineConfig } from '@playwright/test';

export default defineConfig({
    globalSetup: '../support/provide-settings.ts',
});
