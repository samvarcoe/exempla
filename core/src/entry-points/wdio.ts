import { inspect } from 'node:util';
import { setDriver } from '../../../adapters/driver/src/process-driver.ts';
import type { MochaNativeTest } from '../../../adapters/driver/src/mocha/driver.ts';
import { wdioDriver } from '../../../adapters/driver/src/wdio/driver.ts';
import { openRun } from '../config.ts';

declare module '../types.ts' {
    interface NativeTypes { wdio: { test: MochaNativeTest; options: never } }
}

// The testrunner loads its configuration in the launcher and again in every worker before any test file.
setDriver(wdioDriver);

// The testrunner logs a service's failure and carries on, unless the error has this name. It prints the
// failure's stack alone, without the cause chain every other runner prints (9.33.1).
const SEVERE = 'SevereServiceError';

// Instantiated in the launcher, where `onPrepare` runs, and again in each worker, where it does nothing.
class ExemplaService {
    // Runs in the launcher before any worker exists, and every worker inherits the run through its environment.
    async onPrepare(config: { framework?: string }): Promise<void> {
        try {
            // The testrunner fills in its default, Mocha, before any hook runs (9.33.1).
            if (config.framework !== 'mocha') {
                throw new Error('Exempla requires framework: \'mocha\' in your runner\'s configuration, so tests run on Mocha, the framework exempla/wdio supports');
            }

            await openRun();
        }
        catch (error) {
            // Whatever was thrown, as the other runners print it, so a value that is not an Error stops the run too.
            const severe = new Error();
            severe.name = SEVERE;
            severe.stack = inspect(error);

            throw severe;
        }
    }
}

// A pair, the one form both the testrunner's types and its configuration check accept (9.33.1).
export const exempla = (): [typeof ExemplaService, Record<string, never>] => [ExemplaService, {}];
