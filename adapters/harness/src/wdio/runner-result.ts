import type { Evidence } from '../../../reporter/src/index.ts';
import { killedBySignal } from '../contract.ts';
import type { RunnerResult } from '../contract.ts';

interface LogEntry {
    level: string;
    logger: string;
    message: string;
}

const ENTRY = /^\d{4}-\d{2}-\d{2}T[\d:.]+Z (\w+) (\S+): (.*)$/;
// A worker's log lines lead with its id, which is the log's framing, not the message.
const WORKER_PREFIX = /^\[[\w-]+\] /;

const entriesIn = (log: string): LogEntry[] => {
    const entries: LogEntry[] = [];

    for (const line of log.split('\n').map((framed) => framed.replace(WORKER_PREFIX, ''))) {
        const start = ENTRY.exec(line);

        if (start) {
            entries.push({ level: start[1], logger: start[2], message: start[3] });
        }
        else if (entries.length > 0) {
            entries.at(-1)!.message += `\n${line}`;
        }
    }

    return entries;
};

// How the testrunner logs an error outside any test (9.33.1). A worker's runner logs what stopped its
// run. The launcher logs a worker a signal killed, and a run that found no test files.
const RUN_FAILED = (entry: LogEntry): boolean => entry.level === 'ERROR' && entry.logger === '@wdio/runner';
const WORKER_KILLED = /^Runner \S+ was terminated by (\w+)/;
const NO_TEST_FILES = /^No specs found to run/;

export const runnerResultFrom = (exitCode: number, evidence: Evidence | undefined, errorOutput: string): RunnerResult => {
    const entries = entriesIn(errorOutput);

    const killed = entries.map((entry) => WORKER_KILLED.exec(entry.message)).find((match) => match !== null);

    if (killed) {
        throw new Error(killedBySignal(killed[1]));
    }

    const failed = entries.find(RUN_FAILED);

    if (failed) {
        throw new Error(failed.message);
    }

    if (entries.some((entry) => NO_TEST_FILES.test(entry.message))) {
        throw new Error('No test files found');
    }

    if (evidence === undefined) {
        throw new Error(errorOutput);
    }

    return { exitCode, evidence };
};
