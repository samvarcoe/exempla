import { feature } from '#exempla';
import { logger } from '#utils/logger';
import { afterEach } from '../../../../../../../adapters/harness/src/hooks.ts';

feature('feature-teardown-each-fail', ({ scenario }) => {
    afterEach(async () => {
        throw new Error('feature-teardown-each-fail-breadcrumb');
    });

    scenario('A passing scenario', async ({ given }) => {
        given.met();
        logger.info('feature-teardown-each-fail-log-breadcrumb');
    });
});
