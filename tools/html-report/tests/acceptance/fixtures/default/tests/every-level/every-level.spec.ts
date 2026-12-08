import { feature } from '#exempla';
import { logger } from '#utils/logger';

feature('every-level', ({ scenario }) => {
    scenario('A claim logging at every level', async ({ given }) => {
        given.met();
        logger.debug('debug-breadcrumb');
        logger.info('info-breadcrumb');
        logger.warn('warn-breadcrumb');
        logger.error('error-breadcrumb');
    });
});
