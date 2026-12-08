import { setDriver } from '../../../adapters/driver/src/process-driver.ts';
import { mochaDriver } from '../../../adapters/driver/src/mocha/driver.ts';
import type { MochaNativeTest } from '../../../adapters/driver/src/mocha/driver.ts';
import { openRun } from '../config.ts';
import { hasRun } from '../run.ts';

// tsc drops triple-slash directives and empty type-only imports from the `.d.ts` it emits. So the
// declarations cannot pull in `@types/mocha`, and a consumer lists `mocha` beside `exempla/mocha` in `types`.
declare module '../types.ts' {
    interface NativeTypes { mocha: { test: MochaNativeTest; options: never } }
}

setDriver(mochaDriver);

// A hooks function, not a top-level await. An await makes this a module Mocha can only import, so every
// process would pay a failed require() before the import.
export const mochaHooks = async (): Promise<Record<string, never>> => {
    if (!hasRun()) {
        await openRun();
    }

    return {};
};
