import type { EvidenceFile } from '../../../reporter/src/index.ts';
import { killedBySignal } from '../contract.ts';
import type { RunnerResult } from '../contract.ts';

const WORKER_KILLED = /worker process exited unexpectedly \(code=null, signal=(\w+)\)/;

export const runnerResultFrom = (exitCode: number, written: EvidenceFile | undefined, errorOutput: string): RunnerResult => {
    if (written === undefined) {
        throw new Error(errorOutput);
    }

    const [error] = written.errors;

    if (error !== undefined) {
        throw new Error(error);
    }

    const killed = written.evidence.map((verdict) => WORKER_KILLED.exec(verdict.reason ?? '')).find((match) => match !== null);

    if (killed) {
        throw new Error(killedBySignal(killed[1]));
    }

    return { exitCode, evidence: written.evidence };
};
