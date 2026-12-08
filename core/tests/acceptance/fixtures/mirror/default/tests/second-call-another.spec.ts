import { feature } from '#exempla';
import { traceHook } from '../../../../../../../adapters/harness/src/trace.ts';

feature('second-call-another', ({ scenario }) => {
    scenario('A scenario', async ({ given }) => {
        traceHook('test ran');
        given.met();
    });
});

feature('other', ({ scenario }) => {
    scenario('A scenario', async ({ given }) => {
        traceHook('test ran');
        given.met();
    });
});
