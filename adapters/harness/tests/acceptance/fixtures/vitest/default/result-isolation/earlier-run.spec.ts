import { afterAll, beforeAll, describe, it } from 'vitest';
import { traceHook } from '../../../../../../src/trace.ts';

describe('Earlier run', () => {
    beforeAll(() => traceHook('earlier run: before all'));
    afterAll(() => traceHook('earlier run: after all'));

    it('the earlier run\'s test passes', () => traceHook('earlier run: the passing test'));

    it('the earlier run\'s test fails', () => {
        throw new Error('the earlier run\'s test failed deliberately');
    });

    it.skip('the earlier run\'s test is skipped', () => {
    });
});
