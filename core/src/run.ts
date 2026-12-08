const RUN_LAUNCHER = 'EXEMPLA_LAUNCHER_PID';
const RUN_REQUIREMENTS = 'EXEMPLA_REQUIREMENTS';
const RUN_TESTS = 'EXEMPLA_TESTS';
const RUN_TAG_EXPRESSION = 'EXEMPLA_TAG_EXPRESSION';
const EXECUTION_RECORD_FILE = 'EXEMPLA_EXECUTION_RECORD_FILE';

// An empty expression parses to a node that includes every scenario.
export const DEFAULT_TAG_EXPRESSION = '';

export type Configuration = { tagExpression: string; requirements: string; tests: string };

export type RunStamp = { requirements: string; tests: string; tagExpression?: string; executionRecordFile?: string };

// Any failure means no run of ours: no such process, one owned by another user, or no stamped pid at all.
const isAlive = (pid: number): boolean => {
    try {
        process.kill(pid, 0);
        return true;
    }
    catch {
        return false;
    }
};

export const hasRun = (): boolean => isAlive(Number(process.env[RUN_LAUNCHER]));

// Delete, never skip, an unset option: the environment may hold a finished run's value.
const stamp = (name: string, value: string | undefined): void => {
    if (value === undefined) {
        delete process.env[name];
    }
    else {
        process.env[name] = value;
    }
};

export const stampRun = ({ requirements, tests, tagExpression, executionRecordFile }: RunStamp): void => {
    stamp(RUN_LAUNCHER, String(process.pid));
    stamp(RUN_REQUIREMENTS, requirements);
    stamp(RUN_TESTS, tests);
    stamp(RUN_TAG_EXPRESSION, tagExpression);
    stamp(EXECUTION_RECORD_FILE, executionRecordFile);
};

// Trusted on read: the launching process validated every value before stamping it.
// The message names no entry point: this process cannot know which one is missing.
export const getConfiguration = (): Configuration => {
    if (!hasRun()) {
        throw new Error('feature() was called in a process with no run: load Exempla\'s entry point in your runner\'s configuration, so the run opens before any test file');
    }

    return { requirements: process.env[RUN_REQUIREMENTS]!, tests: process.env[RUN_TESTS]!, tagExpression: process.env[RUN_TAG_EXPRESSION] ?? DEFAULT_TAG_EXPRESSION };
};

export const getExecutionRecordFile = (): string | undefined => process.env[EXECUTION_RECORD_FILE];
