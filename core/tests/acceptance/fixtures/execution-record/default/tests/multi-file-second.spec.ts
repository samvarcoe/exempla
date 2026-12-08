import { feature } from '#exempla';
import { logger } from '#utils/logger';

feature('multi-file-second', ({ scenario }) => {
    scenario('Multi file second scenario', async ({ given }) => {
        given.met();

        const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

        if (!reportingClock) {
            throw new Error('reportingClock fake timer not found on globalThis');
        }
        reportingClock.tick(60000);
        logger.info('multi-file-second-breadcrumb');
    });
});
