import { setDriver } from '../../../adapters/driver/src/process-driver.ts';
import { playwrightDriver } from '../../../adapters/driver/src/playwright/driver.ts';
import type { PlaywrightNativeOptions, PlaywrightNativeTest } from '../../../adapters/driver/src/playwright/driver.ts';
import { openRun } from '../config.ts';
import { hasRun } from '../run.ts';

declare module '../types.ts' {
    interface NativeTypes { playwright: { test: PlaywrightNativeTest; options: PlaywrightNativeOptions } }
}

setDriver(playwrightDriver);

// Playwright loads its configuration in every process before any test file, the main process first. A
// worker inherits the run through the environment the main process stamped.
if (!hasRun()) {
    await openRun();
}
