import { test } from '@playwright/test';
import { observedMode } from '../support/observed-mode.ts';

test.describe('Execution mode', () => {
    test(`mode: ${observedMode()}`, () => {
    });
});
