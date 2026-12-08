import { feature } from '#exempla';
import { logger } from '#utils/logger';

// The fake clock makes the tie certain: it is never ticked, so every event of the run shares an instant.
const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

// The messages sort in reverse of the order they are written, so an order read from content fails.
feature('same-instant-logs', ({ rule }) => {
    rule('A rule logging at one instant', ({ scenario }) => {
        scenario('Scenario logging twice at one instant', async ({ given }) => {
            given.met();
            logger.info('Submitting the order');
            logger.info('Awaiting the confirmation');
        });
    });
});
