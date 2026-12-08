import { feature } from '#exempla';
import { traceHook } from '../../../../../../../adapters/harness/src/trace.ts';

feature('b', ({ scenario }) => {
    scenario('A scenario in no feature file', async ({ given }) => {
        traceHook('test ran');
        given.met();
    });
});
