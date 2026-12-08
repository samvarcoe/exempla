import { feature } from '#exempla';
import { logger } from '#utils/logger';

// Logs an entry, so a record written despite the configuration would carry something to notice.
feature('no-report', ({ scenario }) => {
    scenario('A scenario', async ({ given }) => {
        given.met();
        logger.info('no-report-breadcrumb');
    });
});
