import path from 'node:path';
import { defineConfig } from '@playwright/test';

const root = path.resolve(import.meta.dirname, '../../../../..');

// Absolute, since Playwright matches a relative pattern anywhere below the root, Stryker's sandboxes included.
export default defineConfig({
    testDir: root,
    testMatch: [path.join(import.meta.dirname, 'template.spec.ts'), path.join(root, '.tmp/performance/baseline/playwright/specs/*.spec.ts')],
});
