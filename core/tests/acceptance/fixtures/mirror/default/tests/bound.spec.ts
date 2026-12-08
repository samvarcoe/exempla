import { feature } from '#exempla';
import { traceHook } from '../../../../../../../adapters/harness/src/trace.ts';

feature('bound', ({ scenario }) => {
    scenario('A scenario bound directly below the root', async ({ given }) => {
        traceHook('test ran');
        given.met();
    });
});
