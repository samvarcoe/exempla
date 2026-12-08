import { feature } from '#exempla';
import { logger } from '#utils/logger';

feature('log-with-detail', ({ scenario }) => {
    scenario('A scenario logging detail', async ({ given }) => {
        given.met();
        logger.info('log-with-detail-breadcrumb', { tenant: '3f9a', roles: ['admin', 'auditor'] });
    });
});
