import { createRequire } from 'node:module';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evidenceFile } from '../evidence-file.ts';
import type { RunnerResult, Launch } from '../contract.ts';
import type { ModeOf } from '../runner-variant.ts';
import { killedBySignal } from '../contract.ts';
import { launchRunner } from '../runner-process.ts';
import { runnerResultFrom } from './runner-result.ts';

const here = path.dirname(fileURLToPath(import.meta.url));

// Absolute: Mocha runs in the project's directory, where a relative path resolves elsewhere.
const reporter = path.resolve(here, '../../../reporter/src/mocha/evidence-reporter.cjs');

const mochaBinFor = (cwd: string): string => createRequire(path.join(cwd, 'index.js')).resolve('mocha/bin/mocha.js');

// The worker count is explicit, so no mode depends on the machine's cores. Mocha's default is one
// fewer than the cores, a single worker on two (11.7.6).
export const MODE: Record<ModeOf<'mocha'>, string[]> = { serial: ['--no-parallel'], parallel: ['--parallel', '--jobs', '2'] };

export const mocha = async ({ config, cwd, tests, env, mode }: Launch): Promise<RunnerResult> => {
    const evidencePath = evidenceFile();

    // `runTests` launches a runner only in a mode the runner offers.
    const exit = await launchRunner([
        mochaBinFor(cwd),
        '--config', config,
        ...MODE[mode as ModeOf<'mocha'>],
        '--reporter', reporter,
        '--reporter-option', `output=${evidencePath}`,
        ...tests,
    ], { cwd, env, evidencePath });

    if (exit.signal !== null) {
        throw new Error(killedBySignal(exit.signal));
    }

    return runnerResultFrom(exit.code ?? 1, exit.written, exit.errorOutput);
};
