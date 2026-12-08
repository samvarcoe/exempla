import { test } from '@playwright/test';
import type { TestDetails } from '@playwright/test';
import { nativeOption } from '../../../../../src/hooks.ts';

const failingItsFirstAttempt = (): () => void => {
    let attempts = 0;

    return () => {
        attempts += 1;

        if (attempts === 1) {
            throw new Error('the first attempt fails');
        }
    };
};

test('the test registered with the supplied option', nativeOption as TestDetails, failingItsFirstAttempt());
test('the test registered without it', failingItsFirstAttempt());
