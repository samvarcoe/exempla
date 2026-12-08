import path from 'node:path';
import { defineConfig } from '@playwright/test';

// Playwright loads its configuration in every process before any test file. Setup loads first, so the run opens
// under its console level.
import './setup.ts';
import '#exempla/playwright';

const root = path.resolve(import.meta.dirname, '../../../..');

// Absolute, since Playwright matches a relative pattern anywhere below the root, Stryker's sandboxes included.
export default defineConfig({
    testDir: root,
    testMatch: [path.join(root, '.tmp/performance/exempla/specs/*.spec.ts')],
});
