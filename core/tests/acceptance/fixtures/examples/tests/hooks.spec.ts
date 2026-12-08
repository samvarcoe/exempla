import { feature } from '#exempla';
import { getDriver } from '../../../../../../adapters/driver/src/process-driver.ts';
import { afterAll, afterEach, beforeAll, beforeEach } from '../../../../../../adapters/harness/src/hooks.ts';
import { traceInEntry } from '../../support/scope-entry.ts';

const serving = (context: unknown, tracepoint: string): void => traceInEntry(`${getDriver().testForHookContext(context).name}: ${tracepoint}`);

feature('hooks', ({ scenario }) => {
    beforeAll(async () => traceInEntry('feature setup'));
    beforeEach(async (context) => serving(context, 'example setup'));

    scenario.each({
        name: 'A scenario with hooks',
        examples: [
            { name: 'first example' },
            { name: 'second example' },
        ],
        test: async ({ given, example: { name } }) => {
            given.met();
            traceInEntry(`${name}: test function`);
        },
    });

    afterEach(async (context) => serving(context, 'example teardown'));
    afterAll(async () => traceInEntry('feature teardown'));
});
