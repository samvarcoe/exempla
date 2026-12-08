import { defineConfig } from '@playwright/test';

// Playwright loads its configuration in every process before any test file, so the import sets the driver everywhere.
import './playwright/set-driver.ts';

export default defineConfig({});
