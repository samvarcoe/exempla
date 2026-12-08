import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EVIDENCE_FILE } from '../../../reporter/src/index.ts';
import type { Evidence } from '../../../reporter/src/index.ts';
import { evidenceFile } from '../evidence-file.ts';
import type { RunnerResult, Launch } from '../contract.ts';
import type { ModeOf } from '../runner-variant.ts';
import { killedBySignal } from '../contract.ts';
import { launchRunner } from '../runner-process.ts';
import { runFile } from '../run-file.ts';
import { runnerResultFrom } from './runner-result.ts';

const here = path.dirname(fileURLToPath(import.meta.url));

// The testrunner loads a reporter through the TypeScript loader it registers for a TypeScript
// configuration, so the source is the file it loads.
const reporter = path.resolve(here, '../../../reporter/src/wdio/evidence-reporter.ts');

// Neither the testrunner's executable nor its manifest is among its package's exports, so it is
// found from the package's entry, which sits in `build/`.
const wdioBinFor = (cwd: string): string =>
    path.resolve(path.dirname(createRequire(path.join(cwd, 'index.js')).resolve('@wdio/cli')), '..', 'bin', 'wdio.js');

// Every test file gets a worker of its own, so a mode is how many run at once. Only the
// configuration's `specs` can group files in one worker, and never a file named with `--spec`.
export const MODE: Record<ModeOf<'wdio'>, string[]> = {
    serial: ['--maxInstances=1'],
    parallel: ['--maxInstances=2'],
};

// The testrunner's own protocol stub, so no worker's session needs a browser. Resolved by
// webdriverio against its own package; not a documented option.
const STUB_PROTOCOL = './protocol-stub.js';

// The negated form, because `--autoXvfb=false` reaches the configuration as the string 'false', which leaves Xvfb on (9.33.1).
const NO_XVFB = '--no-autoXvfb';

// In the order the testrunner numbered the workers.
const takeWorkerEvidence = (workers: string): Evidence | undefined => {
    const directory = path.dirname(workers);
    const files = fs.readdirSync(directory)
        .sort((first, second) => first.localeCompare(second, undefined, { numeric: true }))
        .map((file) => JSON.parse(fs.readFileSync(path.join(directory, file), 'utf8')) as Evidence);

    fs.rmSync(directory, { recursive: true });

    return files.length === 0 ? undefined : files.flat();
};

export const wdio = async ({ config, cwd, tests, env, mode }: Launch): Promise<RunnerResult> => {
    // The workers write elsewhere, so this file stays empty: it only places stderr and the run's clean-up.
    const evidencePath = evidenceFile();

    // The workers write beside this file, so their files get a directory of their own.
    const workers = runFile('evidence.json');

    // `runTests` launches a runner only in a mode the runner offers. An output directory would also
    // open a log file per reporter, which crashes a reporter loaded by absolute path (9.33.1).
    const exit = await launchRunner([
        wdioBinFor(cwd),
        'run', config,
        ...MODE[mode as ModeOf<'wdio'>],
        `--automationProtocol=${STUB_PROTOCOL}`,
        NO_XVFB,
        '--logLevel=error',
        '--outputDir=',
        '--reporters', reporter,
        ...tests.flatMap((test) => ['--spec', test]),
    ], { cwd, env: { ...env, [EVIDENCE_FILE]: workers }, evidencePath });

    const evidence = takeWorkerEvidence(workers);

    if (exit.signal !== null) {
        throw new Error(killedBySignal(exit.signal));
    }

    return runnerResultFrom(exit.code ?? 1, evidence, exit.errorOutput);
};
