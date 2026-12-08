import { feature } from '#exempla';
import { logger } from '#utils/logger';

feature('log-in-test', ({ scenario }) => {
    scenario('A logging claim', async ({ given }) => {
        given.met();
        logger.info('log-in-test-breadcrumb');
    });
});
