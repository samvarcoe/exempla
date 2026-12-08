import { feature } from '#exempla';
import { traceHook } from '../../../../../../../adapters/harness/src/trace.ts';

feature('orphan', ({ scenario }) => {
    scenario('A scenario in no feature file', async ({ given }) => {
        traceHook('test ran');
        given.met();
    });
});
