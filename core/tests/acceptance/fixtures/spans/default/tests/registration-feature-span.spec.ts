import { feature } from '#exempla';
import { traceHook } from '../../../../../../../adapters/harness/src/trace.ts';

feature('registration-feature-span', ({ scenario, span }) => {
    span('Warm the cache', () => traceHook('work ran'));

    scenario('A scenario', async ({ given }) => {
        given.met();
    });
});
