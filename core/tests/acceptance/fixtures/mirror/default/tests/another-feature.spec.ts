import { feature } from '#exempla';
import { traceHook } from '../../../../../../../adapters/harness/src/trace.ts';

feature('other', ({ scenario }) => {
    scenario('A scenario', async ({ given }) => {
        traceHook('test ran');
        given.met();
    });
});
