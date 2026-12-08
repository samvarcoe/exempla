import { traceHook } from '../../../../../../src/trace.ts';

describe('Earlier run', () => {
    before(() => traceHook('earlier run: before all'));
    after(() => traceHook('earlier run: after all'));

    it('the earlier run\'s test passes', () => traceHook('earlier run: the passing test'));

    it('the earlier run\'s test fails', () => {
        throw new Error('the earlier run\'s test failed deliberately');
    });

    it.skip('the earlier run\'s test is skipped', () => {
    });
});
