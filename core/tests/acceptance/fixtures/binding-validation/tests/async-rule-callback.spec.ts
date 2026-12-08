import { feature } from '#exempla';
import { traceHook } from '../../../../../../adapters/harness/src/trace.ts';

feature('async-rule-callback', ({ rule }) => {
    rule('First rule', async ({ scenario }) => {
        scenario('First rule\'s own', async ({ given }) => {
            traceHook('test ran');
            given.met();
        });

        await null;
    });
});
