import type { FullConfig } from '@playwright/test';

// Through the environment, which Playwright passes on to every worker: each load of a test file reads the same settings (1.63.0).
export default function provideSettings(config: FullConfig): void {
    process.env.ADAPTERS_FIXTURE_RUNNER_SETTINGS = JSON.stringify({ workers: config.workers, fullyParallel: config.fullyParallel });
}
