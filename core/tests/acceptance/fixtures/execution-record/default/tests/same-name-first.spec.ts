import { feature } from '#exempla';
import { logger } from '#utils/logger';

feature('same-name-first', ({ scenario }) => {
    scenario('Shared scenario name', async ({ given }) => {
        given.met();
        logger.info('first-feature-breadcrumb');
    });
});
