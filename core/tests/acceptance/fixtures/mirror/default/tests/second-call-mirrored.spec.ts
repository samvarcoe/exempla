import { feature } from '#exempla';
import { traceHook } from '../../../../../../../adapters/harness/src/trace.ts';

feature('second-call-mirrored', ({ scenario }) => {
    scenario('A scenario', async ({ given }) => {
        traceHook('test ran');
        given.met();
    });
});

feature('second-call-mirrored', ({ scenario }) => {
    scenario('A scenario', async ({ given }) => {
        traceHook('test ran');
        given.met();
    });
});
