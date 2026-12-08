import { test } from '@playwright/test';

test.describe('Messageless throw', () => {
    test('the test that throws a value with no message', () => {
        throw { code: 'FIXTURE_THREW_DELIBERATELY' };
    });
});
