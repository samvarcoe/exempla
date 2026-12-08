import { feature } from '#exempla';
import { logger } from '#utils/logger';
import { beforeAll } from '../../../../../../../../adapters/harness/src/hooks.ts';

feature('folds-first', ({ scenario, rule, span }) => {
    beforeAll(async () => {
        logger.info('folds-hook-breadcrumb');
        await span('Start the payment stub', async () => undefined);
    });

    scenario('Failing claim outside any rule', async ({ given }) => {
        given.met();
        throw new Error('the order is not paid');
    });

    rule('A rule', ({ scenario, span }) => {
        beforeAll(async () => {
            await span('Register a saved card', async () => undefined);
        });

        scenario('Passing claim in a rule', async ({ given }) => {
            given.met();
        });

        scenario.each({
            name: 'Parameterised claim in a rule',
            examples: [{ name: 'euro' }, { name: 'sterling' }],
            test: async ({ given }) => {
                given.met();
            },
        });
    });
});
