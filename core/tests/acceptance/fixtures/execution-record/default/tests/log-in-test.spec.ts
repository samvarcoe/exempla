import { feature } from '#exempla';
import { logger } from '#utils/logger';

feature('log-in-test', ({ scenario }) => {
    scenario('A logging scenario', async ({ given }) => {
        given.met();
        logger.warn('log-in-test-breadcrumb');
    });
});
