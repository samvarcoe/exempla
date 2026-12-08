import { traceHook } from '../../../../../harness/src/trace.ts';

describe('Suite', () => {
    it('test', () => {
        traceHook('the test ran');
    });
});
