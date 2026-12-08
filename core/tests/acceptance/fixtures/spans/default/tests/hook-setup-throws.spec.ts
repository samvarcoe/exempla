import { feature } from '#exempla';
import { beforeAll } from '../../../../../../../adapters/harness/src/hooks.ts';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

feature('hook-setup-throws', ({ scenario, span }) => {
    beforeAll(async () => {
        reportingClock.tick(1000);
        span('Start the payment stub', (): void => {
            reportingClock.tick(1000);
            throw new Error('hook-setup-throws-breadcrumb');
        });
    });

    scenario('First scenario', async ({ given }) => {
        given.met();
    });

    scenario('Second scenario', async ({ given }) => {
        given.met();
    });
});
