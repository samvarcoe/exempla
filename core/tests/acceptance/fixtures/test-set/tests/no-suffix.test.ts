import { feature } from '#exempla';
import { traceHook } from '../../../../../../adapters/harness/src/trace.ts';

feature('no-suffix', ({ scenario }) => {
    scenario('A scenario bound from a file without the test suffix', async ({ given }) => {
        traceHook('test ran');
        given.met();
    });
});
