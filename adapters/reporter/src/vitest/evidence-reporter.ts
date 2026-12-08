import * as fs from 'node:fs';
import * as path from 'node:path';
import { stripVTControlCharacters } from 'node:util';
// Vitest's task types come from `vitest/node`: `@vitest/runner` is deprecated (5.0.2).
import type { Reporter, SerializedError, TestCase, TestModule } from 'vitest/node';
import { EVIDENCE_FILE } from '../index.ts';
import type { Evidence, EvidenceFile, EvidenceState, Verdict } from '../index.ts';

// No entry for `pending`: Vitest leaves a test pending only when its worker died (5.0.2). It reports
// that as an error outside any test, so the run fails and no verdict is read.
const STATES: Record<string, EvidenceState> = {
    passed: 'passed',
    failed: 'failed',
    skipped: 'skipped',
};

const suitePath = (testCase: TestCase): string[] => {
    const suites: string[] = [];

    for (let parent = testCase.parent; parent.type === 'suite'; parent = parent.parent) {
        suites.unshift(parent.name);
    }

    return suites;
};

const plain = (message: string): string => stripVTControlCharacters(message);

// Each cause follows the message, which alone can say only that something failed. A killed worker
// arrives as "Worker forks emitted error.", caused by the signal. `[message].join()` reads a
// missing message as empty, with no default for a mutant to undo.
const statedReason = (error: SerializedError): string => {
    const message = plain([error.message].join());

    return error.cause === undefined ? message : `${message}\nCaused by: ${statedReason(error.cause)}`;
};

// Vitest passes a custom reporter no options.
export default class EvidenceReporter implements Reporter {
    // Read at collection: an error a file gains later is a hook's, carried by the tests' states.
    private readonly loadErrors: string[] = [];

    onTestModuleCollected(testModule: TestModule): void {
        this.loadErrors.push(...testModule.errors().map(statedReason));
    }

    onTestRunEnd(testModules: ReadonlyArray<TestModule>, unhandledErrors: ReadonlyArray<SerializedError>): void {
        const evidence: Evidence = [];

        for (const testCase of testModules.flatMap((testModule) => [...testModule.children.allTests()])) {
            const result = testCase.result();

            const verdict: Verdict = {
                path: suitePath(testCase),
                name: testCase.name,
                state: STATES[result.state],
            };

            const [error] = result.errors ?? [];

            // A thrown value with no message has no stated reason: Vitest states the value.
            if (typeof error?.message === 'string') {
                verdict.reason = plain(error.message);
            }

            if (result.state === 'skipped') {
                verdict.reason = result.note;
            }

            evidence.push(verdict);
        }

        const errors = [...this.loadErrors, ...unhandledErrors.map(statedReason)];

        if (testModules.length === 0) {
            errors.push('No test files found');
        }

        const output = process.env[EVIDENCE_FILE];

        if (output) {
            fs.mkdirSync(path.dirname(output), { recursive: true });
            const written: EvidenceFile = { evidence, errors };
            fs.writeFileSync(output, JSON.stringify(written));
        }
    }
}
