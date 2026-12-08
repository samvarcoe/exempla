import { feature } from '#exempla';
import { traceHook } from '../../../../../../adapters/harness/src/trace.ts';
import { afterAll, beforeAll } from '../../../../../../adapters/harness/src/hooks.ts';

feature('feature-excluded', ({ scenario }) => {
    beforeAll(async () => traceHook('before all'));
    afterAll(async () => traceHook('after all'));

    scenario('First scenario in the excluded feature', async ({ given }) => {
        given.met();
        traceHook('first scenario in the excluded feature');
    });

    scenario('Second scenario in the excluded feature', async ({ given }) => {
        given.met();
        traceHook('second scenario in the excluded feature');
    });
});
