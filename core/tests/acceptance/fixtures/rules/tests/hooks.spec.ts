import { feature } from '#exempla';
import { traceHook } from '../../../../../../adapters/harness/src/trace.ts';
import { afterAll, afterEach, beforeAll, beforeEach } from '../../../../../../adapters/harness/src/hooks.ts';

feature('hooks', ({ rule }) => {
    rule('A business rule', ({ scenario }) => {
        beforeAll(async () => traceHook('before all'));
        beforeEach(async () => traceHook('before each'));

        scenario('Scenario in rule', async ({ given }) => {
            given.met();
        });

        afterEach(async () => traceHook('after each'));
        afterAll(async () => traceHook('after all'));
    });
});
