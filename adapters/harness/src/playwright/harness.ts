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

// Playwright loads a reporter through its own transform, so the TypeScript source is the file it
// loads. Absolute, because the run is driven in the project's directory.
const reporter = path.resolve(here, '../../../reporter/src/playwright/evidence-reporter.ts');

const playwrightBinFor = (cwd: string): string => createRequire(path.join(cwd, 'index.js')).resolve('@playwright/test/cli');

// Playwright reads a named file as a pattern, and tests it against every file's absolute path. On
// Windows it also tests the path's forward-slash form (1.63.0). So a name selects any file containing it, and `..` matches any two
// characters. An anchored pattern of the absolute path selects that file alone.
const selecting = (cwd: string) => (test: string): string =>
    `/^${path.resolve(cwd, test).split(path.sep).join('/').replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}$/`;

// The worker count is explicit, so no mode depends on the machine's cores.
export const MODE: Record<ModeOf<'playwright'>, string[]> = {
    serial: ['--workers=1'],
    parallel: ['--workers=2'],
    'fully-parallel': ['--fully-parallel', '--workers=2'],
};

export const playwright = async ({ config, cwd, tests, env, mode }: Launch): Promise<RunnerResult> => {
    const evidencePath = evidenceFile();

    // `runTests` launches a runner only in a mode the runner offers.
    const exit = await launchRunner([
        playwrightBinFor(cwd),
        'test',
        '--config', config,
        ...MODE[mode as ModeOf<'playwright'>],
        `--output=${path.join(path.dirname(evidencePath), 'output')}`,
        `--reporter=${reporter}`,
        ...tests.map(selecting(cwd)),
    ], { cwd, env: { ...env, [EVIDENCE_FILE]: evidencePath }, evidencePath });

    if (exit.signal !== null) {
        throw new Error(killedBySignal(exit.signal));
    }

    return runnerResultFrom(exit.code ?? 1, exit.written, exit.errorOutput);
};
