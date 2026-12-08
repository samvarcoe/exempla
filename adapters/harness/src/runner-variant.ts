import type { Runner } from './contract.ts';

export const MODES = {
    mocha: ['serial', 'parallel'],
    vitest: ['serial', 'parallel', 'concurrent', 'non-isolated', 'threads'],
    playwright: ['serial', 'parallel', 'fully-parallel'],
    wdio: ['serial', 'parallel'],
} as const satisfies Record<Runner, readonly string[]>;

export type ModeOf<R extends Runner> = (typeof MODES)[R][number];
export type ExecutionMode = ModeOf<Runner>;

export interface RunnerVariant {
    runner: Runner;
    mode: ExecutionMode;
}

export const RUNNERS = Object.keys(MODES) as Runner[];

// The pre-commit hook runs the head by name, so a change here changes it there too.
const HEAD = {
    mocha: 'serial',
    wdio: 'parallel',
    vitest: 'concurrent',
    playwright: 'fully-parallel',
} as const satisfies { [R in Runner]: ModeOf<R> };

const HEAD_RUNNERS = Object.keys(HEAD) as Runner[];

export const MATRIX: RunnerVariant[] = [
    ...HEAD_RUNNERS.map((runner) => ({ runner, mode: HEAD[runner] })),
    ...HEAD_RUNNERS.flatMap((runner) => {
        const modes: readonly ExecutionMode[] = MODES[runner];

        return modes.filter((mode) => mode !== HEAD[runner]).map((mode) => ({ runner, mode }));
    }),
];

export const nameOf = ({ runner, mode }: RunnerVariant): string => `${runner}:${mode}`;

const VARIANTS_VARIABLE = 'VARIANTS';

// Each entry names a variant or a bare runner. The selection keeps the variant matrix's order, whatever the variant list's.
export const selectedIn = (env: Record<string, string | undefined>, matrix: RunnerVariant[] = MATRIX): RunnerVariant[] => {
    const list = env[VARIANTS_VARIABLE];

    if (list === undefined) {
        return matrix;
    }

    const runners = [...new Set(matrix.map(({ runner }) => runner))];
    const entries = list.split(',');
    const names = (entry: string, variant: RunnerVariant): boolean => entry === variant.runner || entry === nameOf(variant);
    const unnamed = entries.find((entry) => !matrix.some((variant) => names(entry, variant)));

    if (unnamed !== undefined) {
        throw new Error(`${VARIANTS_VARIABLE} names no runner or runner variant: "${unnamed}" (runners: ${runners.join(', ')}; variants: ${matrix.map(nameOf).join(', ')})`);
    }

    return matrix.filter((variant) => entries.some((entry) => names(entry, variant)));
};

const RUNNER_VARIABLE = 'VARIANT_RUNNER';
const MODE_VARIABLE = 'VARIANT_MODE';

export const runnerVariantIn = (env: Record<string, string | undefined>): RunnerVariant => {
    const runner = env[RUNNER_VARIABLE];
    const runners = `(runners: ${RUNNERS.join(', ')})`;

    if (runner === undefined) {
        throw new Error(`${RUNNER_VARIABLE} is not set ${runners}`);
    }

    if (!RUNNERS.includes(runner as Runner)) {
        throw new Error(`${RUNNER_VARIABLE} names no runner: "${runner}" ${runners}`);
    }

    const mode = env[MODE_VARIABLE];
    const modes: readonly ExecutionMode[] = MODES[runner as Runner];

    if (mode === undefined) {
        throw new Error(`${MODE_VARIABLE} is not set (available modes for ${runner}: ${modes.join(', ')})`);
    }

    if (!modes.includes(mode as ExecutionMode)) {
        throw new Error(`"${mode}" is not a valid mode for ${runner} (available modes: ${modes.join(', ')})`);
    }

    return { runner: runner as Runner, mode: mode as ExecutionMode };
};

export const selectRunnerVariant = ({ runner, mode }: RunnerVariant): void => {
    process.env[RUNNER_VARIABLE] = runner;
    process.env[MODE_VARIABLE] = mode;
};

// Set by the runner-variant interface as Mocha takes it up; a mutation run's bridge requires it.
export const RUNNER_VARIANTS_INTERFACE = '__runnerVariantsInterface__';
