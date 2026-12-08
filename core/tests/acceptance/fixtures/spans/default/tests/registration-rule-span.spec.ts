import { feature } from '#exempla';
import { traceHook } from '../../../../../../../adapters/harness/src/trace.ts';

feature('registration-rule-span', ({ rule }) => {
    rule('A rule', ({ scenario, span }) => {
        span('Warm the cache', () => traceHook('work ran'));

        scenario('A scenario', async ({ given }) => {
            given.met();
        });
    });
});
