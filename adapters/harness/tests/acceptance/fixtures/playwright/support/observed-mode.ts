import { isDeepStrictEqual } from 'node:util';

interface RunnerSettings {
    workers: number;
    fullyParallel: boolean;
}

const MODES: Record<string, RunnerSettings> = {
    serial: { workers: 1, fullyParallel: false },
    parallel: { workers: 2, fullyParallel: false },
    'fully-parallel': { workers: 2, fullyParallel: true },
};

export const observedMode = (): string => {
    const settings: unknown = JSON.parse(process.env.ADAPTERS_FIXTURE_RUNNER_SETTINGS ?? 'null');

    return Object.keys(MODES).find((mode) => isDeepStrictEqual(MODES[mode], settings)) ?? `no mode: ${JSON.stringify(settings)}`;
};
