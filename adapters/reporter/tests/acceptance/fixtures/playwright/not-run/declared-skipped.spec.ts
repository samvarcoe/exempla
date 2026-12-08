import { test } from '@playwright/test';

test.describe('Declared skipped', () => {
    test.skip('the test the runner was told to skip', () => {
    });
});
