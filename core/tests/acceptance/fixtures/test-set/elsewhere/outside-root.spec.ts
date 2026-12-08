import { feature } from '#exempla';
import { traceHook } from '../../../../../../adapters/harness/src/trace.ts';

feature('outside-root', ({ scenario }) => {
    scenario('A scenario bound from outside the test root', async ({ given }) => {
        traceHook('test ran');
        given.met();
    });
});
