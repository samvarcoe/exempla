import { feature } from '#exempla';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

feature('failing', ({ scenario }) => {
    scenario('Failing scenario', async ({ given }) => {
        given.met();
        reportingClock.tick(60000);
        throw new Error('test-failure-breadcrumb');
    });
});
