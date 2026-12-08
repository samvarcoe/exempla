import { feature } from '#exempla';
import { traceHook } from '../../../../../../../adapters/harness/src/trace.ts';

feature('shared', ({ scenario }) => {
    scenario('A scenario under a root both trees share', async ({ given }) => {
        traceHook('test ran');
        given.met();
    });
});
