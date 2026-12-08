import * as fs from 'node:fs';
import * as path from 'node:path';
import { traceHook } from '../../../../../harness/src/trace.ts';

const runnerVariant = (): string => `${process.env.VARIANT_RUNNER}:${process.env.VARIANT_MODE}`;
const loadedOn = runnerVariant();
const loads = process.env.LOADS_DIRECTORY ?? '';
const worker = globalThis as { filesLoadedSinceLastTest?: number };

traceHook(`second: loaded on ${loadedOn}`);
worker.filesLoadedSinceLastTest = (worker.filesLoadedSinceLastTest ?? 0) + 1;
fs.writeFileSync(path.join(loads, `second-${process.env.VARIANT_RUNNER}-${process.env.VARIANT_MODE}`), '');

describe('Second suite', () => {
    const registeredOn = runnerVariant();

    it(`second: loaded on ${loadedOn}, registered on ${registeredOn}`, async () => {
        traceHook(`second: ran on ${runnerVariant()}, files loaded in its worker since its last test: ${worker.filesLoadedSinceLastTest}`);
        worker.filesLoadedSinceLastTest = 0;

        // Neither worker finishes its first item until two files have loaded.
        // The project's timeout allows for a worker slow to start while this waits.
        while (fs.readdirSync(loads).length < 2) {
            await new Promise((resolve) => setTimeout(resolve, 10));
        }
    });
});
