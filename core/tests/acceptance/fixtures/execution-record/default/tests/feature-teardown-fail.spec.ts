import { feature } from '#exempla';
import { logger } from '#utils/logger';
import { afterAll } from '../../../../../../../adapters/harness/src/hooks.ts';

feature('feature-teardown-fail', ({ scenario }) => {
    afterAll(async () => {
        throw new Error('feature-teardown-fail-breadcrumb');
    });

    scenario('A passing scenario', async ({ given }) => {
        given.met();
        logger.info('feature-teardown-fail-log-breadcrumb');
    });
});
