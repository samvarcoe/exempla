import { describe, it } from 'vitest';
import { traceHook } from '../../../../../../src/trace.ts';

describe('Killed after recording', () => {
    it('records a tracepoint and kills its own process', () => {
        traceHook('recorded before the process died');
        process.kill(process.pid, 'SIGKILL');
    });
});
