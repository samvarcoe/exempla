import type { Evidence } from '../../reporter/src/index.ts';
import type { ExecutionMode } from './runner-variant.ts';

export type Runner = 'mocha' | 'vitest' | 'playwright' | 'wdio';

// `runTests` resolves `config` and `cwd` to absolute paths, and leaves `tests` relative to `cwd`.
export interface Launch {
    config: string;
    cwd: string;
    tests: string[];
    env: Record<string, string>;
    mode: ExecutionMode;
}

export interface RunnerResult {
    exitCode: number;
    evidence: Evidence;
}

export interface RunResult extends RunnerResult {
    trace: string[];
}

export interface RunFailure extends Error {
    trace: string[];
}

export type Harness = (launch: Launch) => Promise<RunnerResult>;

export const killedBySignal = (signal: string): string => `Run killed by signal: ${signal}`;
