import { feature } from '#exempla';
import { traceHook } from '../../../../../../adapters/harness/src/trace.ts';

feature('async-feature-callback', async ({ scenario }) => {
    scenario('Registering', async ({ given }) => {
        traceHook('test ran');
        given.met();
    });

    await null;
});
