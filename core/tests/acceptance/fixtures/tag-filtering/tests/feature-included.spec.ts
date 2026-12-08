import { feature } from '#exempla';
import { traceHook } from '../../../../../../adapters/harness/src/trace.ts';

feature('feature-included', ({ scenario }) => {
    scenario('Scenario in the other feature', async ({ given }) => {
        given.met();
        traceHook('scenario in the other feature');
    });
});
