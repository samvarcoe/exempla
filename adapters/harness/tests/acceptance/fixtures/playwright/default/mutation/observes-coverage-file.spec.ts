import { test } from '@playwright/test';

test.describe('Observes coverage file', () => {
    test(`coverage file: ${process.env.STRYKER_COVERAGE_FILE ?? 'unset'}`, () => {
    });
});
