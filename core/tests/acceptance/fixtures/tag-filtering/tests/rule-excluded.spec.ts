import { feature } from '#exempla';
import { traceHook } from '../../../../../../adapters/harness/src/trace.ts';
import { afterAll, beforeAll } from '../../../../../../adapters/harness/src/hooks.ts';

feature('rule-excluded', ({ rule }) => {
    rule('Included rule', ({ scenario }) => {
        scenario('Scenario in the included rule', async ({ given }) => {
            given.met();
            traceHook('scenario in the included rule');
        });
    });

    rule('Excluded rule', ({ scenario }) => {
        beforeAll(async () => traceHook('before all'));
        afterAll(async () => traceHook('after all'));

        scenario('Scenario in the excluded rule', async ({ given }) => {
            given.met();
            traceHook('scenario in the excluded rule');
        });
    });
});
