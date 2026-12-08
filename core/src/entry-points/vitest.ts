import { fileURLToPath } from 'node:url';
import type { TestOptions } from 'vitest';
import type { VitestPluginContext } from 'vitest/node';
import { setDriver } from '../../../adapters/driver/src/process-driver.ts';
import { vitestDriver } from '../../../adapters/driver/src/vitest/driver.ts';
import type { VitestNativeTest } from '../../../adapters/driver/src/vitest/driver.ts';
import { openRun } from '../config.ts';

declare module '../types.ts' {
    interface NativeTypes { vitest: { test: VitestNativeTest; options: TestOptions } }
}

// Also loads in the main process, which is safe: only calling Vitest's registration functions outside a worker fails (5.0.2).
setDriver(vitestDriver);

const setupFile = fileURLToPath(import.meta.url);

export const exempla = () => ({
    name: exempla.name,

    config: () => ({
        test: { setupFiles: [setupFile] },
    }),

    configureVitest: async ({ project }: VitestPluginContext): Promise<void> => {
        // Vitest runs after-hooks as a stack unless told otherwise. It reports a throw here as a
        // `Startup Error` and exits 1 before any worker starts (5.0.2).
        if (project.config.sequence.hooks !== 'list') {
            throw new Error('Exempla requires sequence.hooks: \'list\' in your runner\'s configuration, so after-hooks run in registration order');
        }

        await openRun();
    },
});
