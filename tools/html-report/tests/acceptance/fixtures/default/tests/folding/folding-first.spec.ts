import { feature } from '#exempla';
import { logger } from '#utils/logger';
import { beforeAll } from '../../../../../../../../adapters/harness/src/hooks.ts';

feature('folding-first', ({ scenario, rule }) => {
    beforeAll(() => {
        logger.info('folding-hook-breadcrumb');
    });

    scenario('Failing claim outside any rule', async ({ given }) => {
        given.met();
        throw new Error('the order is not paid');
    });

    rule('First rule', ({ scenario }) => {
        scenario('Passing claim in the first rule', async ({ given }) => {
            given.met();
        });
    });

    rule('Second rule', ({ scenario }) => {
        scenario('Passing claim in the second rule', async ({ given }) => {
            given.met();
        });
    });
});
