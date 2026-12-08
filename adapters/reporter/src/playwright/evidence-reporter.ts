import * as fs from 'node:fs';
import * as path from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import type { FullConfig, Reporter, Suite, TestCase, TestError, TestResult } from '@playwright/test/reporter';
import { EVIDENCE_FILE } from '../index.ts';
import type { Evidence, EvidenceFile, EvidenceState, Verdict } from '../index.ts';

// No entry for `interrupted`, the state of a test running when the run itself is interrupted,
// which no launch does.
const STATES: Record<string, EvidenceState> = {
    passed: 'passed',
    failed: 'failed',
    timedOut: 'failed',
    skipped: 'skipped',
};

// Playwright's root, project and file suites are its own, not suites a test file registered.
const suitePath = (testCase: TestCase): string[] => {
    const suites: string[] = [];

    for (let parent = testCase.parent; parent.type === 'describe'; parent = parent.parent!) {
        suites.unshift(parent.title);
    }

    return suites;
};

const plain = (message: string): string => stripVTControlCharacters(message);

// Playwright's error for a run whose configuration selects no test files (1.63.0). Named files that
// match nothing get these words with advice appended, so that error reaches the caller in Playwright's own wording.
const NO_TEST_FILES = 'Error: No tests found';

// A thrown value that is not an Error has no message, only the value inspected.
const statedReason = (error: TestError): string => plain(error.message ?? error.value!);

// A skip states its description on the annotation it adds, as `fixme` does (1.63.0). No other test carries one.
const skipReason = (result: TestResult): string | undefined => result.annotations.findLast(({ type }) => type === 'skip' || type === 'fixme')?.description;

// Playwright passes a reporter named on the command line no options.
export default class EvidenceReporter implements Reporter {
    private root!: Suite;

    private readonly errors: string[] = [];

    onBegin(_config: FullConfig, suite: Suite): void {
        this.root = suite;
    }

    onError(error: TestError): void {
        const reason = statedReason(error);

        this.errors.push(reason === NO_TEST_FILES ? 'No test files found' : reason);
    }

    onEnd(): void {
        const evidence: Evidence = [];

        for (const testCase of this.root.allTests()) {
            // A result per attempt, so the verdict is the last. A test Playwright did not run has a
            // skipped result.
            const result = testCase.results.at(-1)!;

            const verdict: Verdict = {
                path: suitePath(testCase),
                name: testCase.title,
                state: STATES[result.status],
            };

            const [error] = result.errors;

            verdict.reason = error ? statedReason(error) : skipReason(result);

            evidence.push(verdict);
        }

        const output = process.env[EVIDENCE_FILE];

        if (output) {
            fs.mkdirSync(path.dirname(output), { recursive: true });
            const written: EvidenceFile = { evidence, errors: this.errors };
            fs.writeFileSync(output, JSON.stringify(written));
        }
    }
}
