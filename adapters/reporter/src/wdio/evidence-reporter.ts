import * as fs from 'node:fs';
import * as path from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import WDIOReporter from '@wdio/reporter';
import type { RunnerStats, SuiteStats, TestStats } from '@wdio/reporter';
import { EVIDENCE_FILE } from '../index.ts';
import type { EvidenceState, Verdict } from '../index.ts';

// A test Mocha holds pending and one that skips itself are both `skipped` (9.33.1).
const STATES: Record<string, EvidenceState> = {
    passed: 'passed',
    failed: 'failed',
    skipped: 'skipped',
};

const plain = (message: string): string => stripVTControlCharacters(message);

// The testrunner runs a reporter in each worker, one per test file. So each worker writes its
// verdicts to a file of its own, beside the one the environment names.
export default class EvidenceReporter extends WDIOReporter {
    private readonly verdicts: Verdict[] = [];

    // A test's stats carry only a joined title, so its path is the nesting of the suite events
    // around it. Mocha's root suite raises no event.
    private readonly enclosing: string[] = [];

    onSuiteStart(suite: SuiteStats): void {
        this.enclosing.push(suite.title);
    }

    onSuiteEnd(): void {
        this.enclosing.pop();
    }

    // An attempt Mocha retries does not end, so a test ends once, in its final state.
    onTestEnd(test: TestStats): void {
        const verdict: Verdict = {
            path: [...this.enclosing],
            name: test.title,
            state: STATES[test.state],
        };

        if (test.error) {
            verdict.reason = plain(test.error.message);
        }

        this.verdicts.push(verdict);
    }

    onRunnerEnd(runner: RunnerStats): void {
        const output = process.env[EVIDENCE_FILE];

        if (output) {
            fs.mkdirSync(path.dirname(output), { recursive: true });
            fs.writeFileSync(path.join(path.dirname(output), `${runner.cid}.json`), JSON.stringify(this.verdicts));
        }
    }
}
