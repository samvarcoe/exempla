import type { EvidenceFile } from '../../../reporter/src/index.ts';
import { killedBySignal } from '../contract.ts';
import type { RunnerResult } from '../contract.ts';

const WORKER_KILLED = /Worker terminated Unexpectedly[\s\S]*?signalCode: `(\w+)`/;

export const runnerResultFrom = (exitCode: number, written: EvidenceFile | undefined, errorOutput: string): RunnerResult => {
    if (written === undefined) {
        throw new Error(errorOutput);
    }

    const [error] = written.errors;

    if (error !== undefined) {
        const killed = WORKER_KILLED.exec(error);

        throw new Error(killed ? killedBySignal(killed[1]) : error);
    }

    return { exitCode, evidence: written.evidence };
};
