import { feature } from '#exempla';
import { logger } from '#utils/logger';
import { beforeAll } from '../../../../../../../../adapters/harness/src/hooks.ts';

feature('filtering-first', ({ scenario, rule }) => {
    beforeAll(() => {
        logger.info('filtering-hook-breadcrumb');
    });

    scenario('Failing claim outside any rule', async ({ given }) => {
        given.met();
        throw new Error('the order is not paid');
    });

    scenario('Passing claim outside any rule', async ({ given }) => {
        given.met();
    });

    scenario('Skipped claim outside any rule', async ({ given }) => {
        given.unmet('the shop does not serve the region');
    });

    rule('First rule', ({ scenario }) => {
        scenario('Passing claim in the first rule', async ({ given }) => {
            given.met();
        });

        scenario.each({
            name: 'Parameterised claim in the first rule',
            examples: [
                { name: 'passing example', fails: false },
                { name: 'failing example', fails: true },
            ],
            test: async ({ given, example }) => {
                given.met();

                if (example.fails) {
                    throw new Error('the example does not hold');
                }
            },
        });
    });

    rule('Second rule', ({ scenario }) => {
        scenario('Blocked claim in the second rule', async () => {
            throw new Error('setup throws before the precondition is met');
        });
    });
});
