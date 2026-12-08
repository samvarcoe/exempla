import { runTests } from '../../../../adapters/harness/src/index.ts';
import type { RunOptions, RunResult } from '../../../../adapters/harness/src/index.ts';
import type { Evidence, Verdict } from '../../../../adapters/reporter/src/index.ts';

export const rejectionOf = async (call: Promise<unknown>): Promise<unknown> => {
    try {
        await call;
    }
    catch (error) {
        return error;
    }

    throw new Error('Expected the call to reject, but it resolved');
};

export const verdictFor = (result: RunResult, name: string): Verdict | undefined =>
    result.evidence.find((verdict) => verdict.name === name);

export const verdictsWith = (result: RunResult, state: Verdict['state']): Verdict[] =>
    result.evidence.filter((verdict) => verdict.state === state);

export const passedOrFailedIn = (result: RunResult): Verdict[] =>
    result.evidence.filter((verdict) => verdict.state === 'passed' || verdict.state === 'failed');

// Playwright states a thrown Error's reason after its name (1.63.0).
export const statedReason = (message: string): RegExp => new RegExp(`^(Error: )?${message.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);

// Playwright fails a run that admits no test with its own refusal (1.63.0), which says the run gave no verdict.
export const evidenceOfRunAdmittingNothing = async (options: RunOptions): Promise<Evidence> => {
    try {
        return (await runTests(options)).evidence;
    }
    catch (error) {
        if (!(error as Error).message.includes('No tests found')) {
            throw error;
        }

        return [];
    }
};

// How each framework words a failed `expect.soft(1, label).toBe(expected)` (Vitest 5.0.2, Playwright 1.63.0).
// expect-webdriverio's expect takes no message, so its fixtures pass the label as the value received (6.1.0).
const SOFT_FAILURE_WORDING: Record<string, (label: string, expected: number) => { name: string; message: string }> = {
    vitest: (label, expected) => ({ name: 'AssertionError', message: `${label}: expected 1 to be ${expected} // Object.is equality` }),
    playwright: (label, expected) => ({ name: 'Error', message: `${label}\n\nexpect(received).toBe(expected) // Object.is equality\n\nExpected: ${expected}\nReceived: 1` }),
    wdio: (label, expected) => ({ name: 'Error', message: `expect(received).toBe(expected) // Object.is equality\n\nExpected: ${expected}\nReceived: "${label}"` }),
};

// A runner whose framework offers no soft assertions skips every scenario that reads one.
export const softFailure = (label: string, expected: number): { name: string; message: string } =>
    SOFT_FAILURE_WORDING[`${process.env.VARIANT_RUNNER}`]?.(label, expected) ?? { name: 'none', message: 'no soft assertions' };

export const RUN_START = new Date('2026-04-13T10:00:00.000Z').getTime();
