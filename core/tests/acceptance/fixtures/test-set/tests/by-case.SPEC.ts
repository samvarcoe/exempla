import { feature } from '#exempla';
import { traceHook } from '../../../../../../adapters/harness/src/trace.ts';

feature('by-case', ({ scenario }) => {
    scenario('A scenario bound from a file differing in case', async ({ given }) => {
        traceHook('test ran');
        given.met();
    });
});
