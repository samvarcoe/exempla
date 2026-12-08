import { test } from '@playwright/test';
import { traceHook } from '../../../../../../src/trace.ts';

test.describe('Killed after recording', () => {
    test('records a tracepoint and kills its own process', () => {
        traceHook('recorded before the process died');
        process.kill(process.pid, 'SIGKILL');
    });
});
