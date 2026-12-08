import * as fs from 'node:fs';
import * as path from 'node:path';
import { runTests } from '../../../../../adapters/harness/src/index.ts';

export const RUN_START = new Date('2026-04-13T10:00:00.000Z').getTime();

export type LaunchOptions = { project?: string; tests?: string[]; env?: Record<string, string>; clock?: boolean };

// The run declares the situation's directory alone as its specification, so the page holds only its features.
export const launchSituation = async (situation: string, recordFile: string, { project = 'tools/html-report/tests/acceptance/fixtures/default', tests, env = {}, clock = false }: LaunchOptions = {}): Promise<void> => {
    const testDirectory = `tests/${situation}`;
    const named = tests ?? fs.readdirSync(path.join(project, testDirectory)).sort().map((file) => `${testDirectory}/${file}`);

    await runTests({
        project,
        tests: named,
        env: {
            REQUIREMENTS: `requirements/${situation}/**/*.feature`,
            TESTS: `${testDirectory}/**/*.spec.ts`,
            EXECUTION_RECORD_FILE: recordFile,
            ...(clock ? { REPORTING_CLOCK_START: String(RUN_START) } : {}),
            ...env,
        },
    });
};
