import { isDeepStrictEqual } from 'node:util';
import { inject } from 'vitest';

interface RunnerSettings {
    pool: string;
    isolate: boolean;
    fileParallelism?: boolean;
    concurrent?: boolean;
    maxWorkers?: number;
}

declare module 'vitest' {
    interface ProvidedContext {
        runnerSettings: RunnerSettings;
    }
}

const MODES: Record<string, RunnerSettings> = {
    serial: { pool: 'forks', isolate: true, fileParallelism: false, concurrent: false, maxWorkers: 1 },
    parallel: { pool: 'forks', isolate: true, fileParallelism: true, concurrent: false, maxWorkers: 2 },
    concurrent: { pool: 'forks', isolate: true, fileParallelism: true, concurrent: true, maxWorkers: 2 },
    'non-isolated': { pool: 'forks', isolate: false, fileParallelism: false, concurrent: false, maxWorkers: 1 },
    threads: { pool: 'threads', isolate: true, fileParallelism: true, concurrent: false, maxWorkers: 2 },
};

export const observedMode = (): string => {
    const settings = inject('runnerSettings');

    return Object.keys(MODES).find((mode) => isDeepStrictEqual(MODES[mode], settings)) ?? `no mode: ${JSON.stringify(settings)}`;
};
