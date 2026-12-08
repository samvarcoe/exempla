import { test } from '@playwright/test';

test.describe('Killed by signal', () => {
    test('kills its own process', () => {
        process.kill(process.pid, 'SIGKILL');
    });
});
