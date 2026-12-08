import { feature } from '#exempla';
import { traceHook } from '../../../../../../adapters/harness/src/trace.ts';

feature('await-feature-callback', async ({ scenario }) => {
    scenario('Registering', async ({ given }) => {
        traceHook('test ran');
        given.met();
    });

    await null;

    scenario('Late', async ({ given }) => {
        traceHook('late test ran');
        given.met();
    });
});
