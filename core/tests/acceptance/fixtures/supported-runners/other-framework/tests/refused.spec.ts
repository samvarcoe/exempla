import { feature } from '#exempla';
import { traceHook } from '../../../../../../../adapters/harness/src/trace.ts';

feature('refused', ({ scenario }) => {
    scenario('A scenario the refusal keeps from running', async ({ given }) => {
        traceHook('the scenario ran');
        given.met();
    });
});
