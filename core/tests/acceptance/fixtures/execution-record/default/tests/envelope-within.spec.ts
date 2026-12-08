import { feature } from '#exempla';
import { logger } from '#utils/logger';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

// The file holds one test, so no other test's tick can land between its moments.
feature('envelope-within', ({ scenario }) => {
    scenario('Logging scenario', async ({ given }) => {
        reportingClock.tick(1000);
        logger.info('envelope-within-breadcrumb');
        reportingClock.tick(1000);
        given.met();
        reportingClock.tick(1000);
    });
});
