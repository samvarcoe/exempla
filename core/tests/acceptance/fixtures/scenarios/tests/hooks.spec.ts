import { feature } from '#exempla';
import { traceHook } from '../../../../../../adapters/harness/src/trace.ts';
import { afterAll, afterEach, beforeAll, beforeEach } from '../../../../../../adapters/harness/src/hooks.ts';

feature('hooks', ({ scenario }) => {
    beforeAll(async () => traceHook('before all'));
    beforeEach(async () => traceHook('before each'));

    scenario('Test hooks are used', async ({ given }) => {
        given.met();
    });

    afterEach(async () => traceHook('after each'));
    afterAll(async () => traceHook('after all'));
});
