import { createRequire } from 'node:module';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EVIDENCE_FILE } from '../../../reporter/src/index.ts';
import { evidenceFile } from '../evidence-file.ts';
import type { RunnerResult, Launch } from '../contract.ts';
import type { ModeOf } from '../runner-variant.ts';
import { killedBySignal } from '../contract.ts';
import { launchRunner } from '../runner-process.ts';
import { runnerResultFrom } from './runner-result.ts';

const here = path.dirname(fileURLToPath(import.meta.url));

// Vitest loads a custom reporter through its own module loader, so the TypeScript source is the
// file it loads. Absolute, because the run is driven in the project's directory.
const reporter = path.resolve(here, '../../../reporter/src/vitest/evidence-reporter.ts');

// Vitest's executable is not among its package's exports, so it is found beside the manifest,
// which is.
const vitestBinFor = (cwd: string): string =>
    path.join(path.dirname(createRequire(path.join(cwd, 'index.js')).resolve('vitest/package.json')), 'vitest.mjs');

// Every setting spelled out, so no project's own leaks into a mode. A bare boolean flag followed
// by a test file reads the file as its value. `non-isolated` runs files one at a time: in
// parallel, which files share a process depends on how Vitest spreads them over its workers.
// The worker count is explicit, so no mode depends on the machine's cores. Without file
// parallelism Vitest runs one worker, whatever `maxWorkers` says (5.0.2).
export const MODE: Record<ModeOf<'vitest'>, string[]> = {
    serial: ['--pool=forks', '--isolate=true', '--fileParallelism=false', '--sequence.concurrent=false'],
    parallel: ['--pool=forks', '--isolate=true', '--fileParallelism=true', '--sequence.concurrent=false', '--maxWorkers=2'],
    concurrent: ['--pool=forks', '--isolate=true', '--fileParallelism=true', '--sequence.concurrent=true', '--maxWorkers=2'],
    'non-isolated': ['--pool=forks', '--isolate=false', '--fileParallelism=false', '--sequence.concurrent=false'],
    threads: ['--pool=threads', '--isolate=true', '--fileParallelism=true', '--sequence.concurrent=false', '--maxWorkers=2'],
};

export const vitest = async ({ config, cwd, tests, env, mode }: Launch): Promise<RunnerResult> => {
    const evidencePath = evidenceFile();

    // `runTests` launches a runner only in a mode the runner offers.
    const exit = await launchRunner([
        vitestBinFor(cwd),
        'run',
        '--config', config,
        ...MODE[mode as ModeOf<'vitest'>],
        '--cache=false',
        `--reporter=${reporter}`,
        ...tests,
    ], { cwd, env: { ...env, [EVIDENCE_FILE]: evidencePath }, evidencePath });

    if (exit.signal !== null) {
        throw new Error(killedBySignal(exit.signal));
    }

    return runnerResultFrom(exit.code ?? 1, exit.written, exit.errorOutput);
};
