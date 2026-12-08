import { feature } from '#exempla';
import { logger } from '#utils/logger';

feature('same-name-second', ({ scenario }) => {
    scenario('Shared scenario name', async ({ given }) => {
        given.met();
        logger.info('second-feature-breadcrumb');
    });
});
