import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Harness, RunnerResult, Runner, RunFailure, RunResult } from './contract.ts';
import { runnerVariantIn } from './runner-variant.ts';
import { mocha } from './mocha/harness.ts';
import { throughBridge } from './mutation-bridge.ts';
import { runFile, takeFile } from './run-file.ts';
import { TRACE_FILE } from './trace.ts';
import { playwright } from './playwright/harness.ts';
import { vitest } from './vitest/harness.ts';
import { wdio } from './wdio/harness.ts';

export interface RunOptions {
    project: string;
    tests?: string[];
    env?: Record<string, string>;
}

const CONFIGURATION: Record<Runner, string> = {
    mocha: '.mocharc.json',
    vitest: 'vitest.config.ts',
    playwright: 'playwright.config.ts',
    wdio: 'wdio.conf.ts',
};

const HARNESSES: Record<Runner, Harness> = { mocha, vitest, playwright, wdio };

const launch = async (options: RunOptions, traceFile: string): Promise<RunnerResult> => {
    const env = options.env ?? {};

    // From the launch's own environment, so the variant launched is the one the run reads.
    const { runner, mode } = runnerVariantIn({ ...process.env, ...env });

    const cwd = path.resolve(options.project);

    if (!fs.existsSync(cwd)) {
        throw new Error(`Project does not exist: ${options.project}`);
    }

    const config = path.join(cwd, CONFIGURATION[runner]);

    if (!fs.existsSync(config)) {
        throw new Error(`No ${runner} configuration found in project: ${options.project}`);
    }

    const tests = options.tests ?? [];

    const missing = tests.find((test) => !fs.existsSync(path.resolve(cwd, test)));

    if (missing !== undefined) {
        throw new Error(`Test file does not exist: ${missing}`);
    }

    return throughBridge({ config, cwd, tests, env: { ...env, [TRACE_FILE]: traceFile }, mode }, HARNESSES[runner]);
};

const tracepointsIn = (recorded: string | undefined): string[] => (recorded ?? '').split('\n').filter(Boolean);

// A trace file per `runTests` call, named in the launch's environment, so a run launched inside a run records
// into its own.
export const runTests = async (options: RunOptions): Promise<RunResult> => {
    const traceFile = runFile('trace.txt');
    let result: RunnerResult;

    try {
        result = await launch(options, traceFile);
    }
    catch (error) {
        const failure = error as RunFailure;
        failure.trace = tracepointsIn(takeFile(traceFile));
        throw failure;
    }

    return { ...result, trace: tracepointsIn(takeFile(traceFile)) };
};
