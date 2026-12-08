import { feature } from '#exempla';
import { logger } from '#utils/logger';

logger.info('orphan-breadcrumb');

feature('orphan-log', ({ scenario }) => {
    scenario('A scenario', async ({ given }) => {
        given.met();
    });
});
