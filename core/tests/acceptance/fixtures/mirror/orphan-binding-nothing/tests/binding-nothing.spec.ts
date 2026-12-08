import { traceHook } from '../../../../../../../adapters/harness/src/trace.ts';

const RUNNER = process.env.VARIANT_RUNNER;

const test: (name: string, fn: () => void) => void = RUNNER === 'vitest'
    ? (await import('vitest')).test
    : RUNNER === 'playwright'
        ? (await import('@playwright/test')).test
        : it;

test('A test outside the specification', () => {
    traceHook('test ran');
});
