import { it } from 'vitest';
import type { TestOptions } from 'vitest';
import { nativeOption } from '../../../../../src/hooks.ts';

// Vitest retries a test in the worker that ran it, so the count outlives a failed attempt.
const failingItsFirstAttempt = (): () => void => {
    let attempts = 0;

    return () => {
        attempts += 1;

        if (attempts === 1) {
            throw new Error('the first attempt fails');
        }
    };
};

it('the test registered with the supplied option', nativeOption as TestOptions, failingItsFirstAttempt());
it('the test registered without it', failingItsFirstAttempt());
