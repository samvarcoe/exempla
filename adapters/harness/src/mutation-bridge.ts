import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INSTRUMENTER_CONSTANTS } from '@stryker-mutator/api/core';
import type { InstrumenterContext, MutantCoverage } from '@stryker-mutator/api/core';
import { runFile, takeFile } from './run-file.ts';
import type { Harness, RunnerResult, Launch } from './contract.ts';
import { RUNNER_VARIANTS_INTERFACE } from './runner-variant.ts';

// On the global object, not in module state, so every copy of this module a process loads sees it.
// The suite's process guard removes it after each test.
const OVERRIDE = '__adaptersMutationBridge__';

// mutation-preload.cjs spells these names as literals, since it can import nothing: keep both in
// step.
const COVERAGE_FILE = 'STRYKER_COVERAGE_FILE';
const HIT_LIMIT = 'STRYKER_HIT_LIMIT';
const CURRENT_TEST_ID = 'STRYKER_CURRENT_TEST_ID';

const globals = globalThis as Record<string, unknown>;

// Bridges every run this process launches into the instrumenter context handed here, not Stryker's.
export const enableMutationBridge = (context: InstrumenterContext): void => {
    globals[OVERRIDE] = { context };
};

// Bridges nothing, even in a process holding Stryker's namespace.
export const disableMutationBridge = (): void => {
    globals[OVERRIDE] = { context: undefined };
};

// Stryker's instrumenter context, present only in a process Stryker's runner started.
const strykerContext = (): InstrumenterContext | undefined =>
    globals[INSTRUMENTER_CONSTANTS.NAMESPACE] as InstrumenterContext | undefined;

const bridgedContext = (): InstrumenterContext | undefined => {
    const override = globals[OVERRIDE] as { context: InstrumenterContext | undefined } | undefined;

    return override === undefined ? strykerContext() : override.context;
};

// Beside this module in the source tree and in Stryker's sandbox alike.
const preload = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'mutation-preload.cjs');

// Fields, not the whole context. In the dry run the context also holds every earlier test's coverage,
// which would come back counted twice. Instrumented code reads the active mutant from Stryker's own
// variable when its namespace holds none; the preload seeds the rest.
const forwardEnvironment = (context: InstrumenterContext, coverageFile: string, env: Record<string, string>): Record<string, string> => {
    const environment: Record<string, string> = {
        [COVERAGE_FILE]: coverageFile,
        // Appended, because the suites run under a loader named there.
        NODE_OPTIONS: `${env.NODE_OPTIONS ?? process.env.NODE_OPTIONS ?? ''} --require "${preload}"`.trim(),
    };

    if (context.activeMutant !== undefined) {
        environment[INSTRUMENTER_CONSTANTS.ACTIVE_MUTANT_ENV_VARIABLE] = context.activeMutant;
    }

    if (context.hitLimit !== undefined) {
        environment[HIT_LIMIT] = String(context.hitLimit);
    }

    if (context.currentTestId !== undefined) {
        environment[CURRENT_TEST_ID] = context.currentTestId;
    }

    return environment;
};

// One process's coverage and hit count so far, as the preload appends them.
interface CoverageLine {
    process: string;
    hitCount?: number;
    mutantCoverage?: MutantCoverage;
}

const addCounters = (into: Record<string, number>, counters: Record<string, number>): void => {
    for (const [id, count] of Object.entries(counters)) {
        into[id] = (into[id] ?? 0) + count;
    }
};

// Each process's last line holds its totals. They are added to the instrumenter context, never replace
// it. A parallel run has several processes per test, and some tests make two runs.
const collectCoverage = (context: InstrumenterContext, coverageFile: string): void => {
    const lines = (takeFile(coverageFile) ?? '').split('\n').filter(Boolean).map((line) => JSON.parse(line) as CoverageLine);
    const lastLines = new Map(lines.map((line) => [line.process, line]));

    for (const { hitCount, mutantCoverage } of lastLines.values()) {
        if (hitCount !== undefined) {
            context.hitCount = (context.hitCount ?? 0) + hitCount;
        }

        if (mutantCoverage) {
            const coverage = context.mutantCoverage ??= { static: {}, perTest: {} };
            addCounters(coverage.static, mutantCoverage.static);

            for (const [testId, counters] of Object.entries(mutantCoverage.perTest)) {
                addCounters(coverage.perTest[testId] ??= {}, counters);
            }
        }
    }
};

// Collected even from a run that did not conclude. A file that throws as it loads has already
// executed what it imported, and that coverage belongs to the test. The interface check sits here
// because an interface that never loaded cannot make it.
export const throughBridge = async (launch: Launch, run: Harness): Promise<RunnerResult> => {
    if (strykerContext() !== undefined && globals[RUNNER_VARIANTS_INTERFACE] !== true) {
        throw new Error('The runner-variant mocha interface must be used for mutation runs');
    }

    const context = bridgedContext();

    if (context === undefined) {
        return run(launch);
    }

    const coverageFile = runFile('coverage.jsonl');

    try {
        return await run({ ...launch, env: { ...launch.env, ...forwardEnvironment(context, coverageFile, launch.env) } });
    }
    finally {
        collectCoverage(context, coverageFile);
    }
};
