import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { EvidenceFile } from '../../reporter/src/index.ts';
import { takeEvidence } from './evidence-file.ts';

// Mocha sets this in its workers, where the suites run; a user's shell has none.
const WORKER_MARKER = 'MOCHA_WORKER_ID';

const launcherEnvironment = (): NodeJS.ProcessEnv => {
    const environment = { ...process.env };
    delete environment[WORKER_MARKER];
    return environment;
};

export interface RunnerExit {
    code: number | null;
    signal: NodeJS.Signals | null;
    errorOutput: string;
    written: EvidenceFile | undefined;
}

export const launchRunner = async (args: string[], { cwd, env, evidencePath }: { cwd: string; env: Record<string, string>; evidencePath: string }): Promise<RunnerExit> => {
    // A file, not a pipe. Reading a pipe back costs the run per chunk, and the performance suite would
    // count that against whichever side writes more.
    const errorFile = path.join(path.dirname(evidencePath), 'stderr.txt');
    const errorStream = fs.openSync(errorFile, 'w');

    let exit: { code: number | null; signal: NodeJS.Signals | null };

    try {
        exit = await new Promise((settle, reject) => {
            const runner = spawn(process.execPath, args, {
                cwd,
                env: { ...launcherEnvironment(), ...env },
                stdio: ['ignore', 'ignore', errorStream],
            });

            runner.once('error', reject);
            runner.once('close', (code, signal) => settle({ code, signal }));
        });
    }
    finally {
        fs.closeSync(errorStream);
    }

    // Read before the evidence is taken: taking it removes the run's directory.
    const errorOutput = fs.readFileSync(errorFile, 'utf8').trim();

    return { ...exit, errorOutput, written: takeEvidence(evidencePath) };
};
