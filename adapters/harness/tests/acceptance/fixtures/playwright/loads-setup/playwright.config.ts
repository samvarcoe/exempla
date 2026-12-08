import { defineConfig } from '@playwright/test';

export default defineConfig({
    globalSetup: './setup.ts',
});
