import { feature } from '#exempla';
import { traceHook } from '../../../../../../../adapters/harness/src/trace.ts';

feature('bound', ({ scenario }) => {
    scenario('A bound scenario', async ({ given }) => {
        traceHook('test ran');
        given.met();
    });
});
