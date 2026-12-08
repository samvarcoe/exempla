import { feature } from '#exempla';
import { logger } from '#utils/logger';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

// The file holds one test, so no other test's tick can land between its moments.
feature('envelope-span-logging', ({ scenario }) => {
    scenario('Logging scenario', ({ given, span }) => {
        reportingClock.tick(1000);
        span('Log the breadcrumb', () => {
            reportingClock.tick(1000);
            logger.info('envelope-span-breadcrumb');
            reportingClock.tick(1000);
        });
        given.met();
    });
});
