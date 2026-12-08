import { feature } from '#exempla';
import { logger } from '#utils/logger';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

feature('log-with-detail', ({ scenario }) => {
    scenario('A claim logging detail', async ({ given }) => {
        given.met();
        reportingClock.tick(10);
        logger.info('log-with-detail-breadcrumb', { tenant: '3f9a', roles: ['admin', 'auditor'] });
    });
});
