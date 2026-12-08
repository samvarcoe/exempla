import { feature } from '#exempla';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

feature('blocked', ({ scenario }) => {
    scenario('Blocked scenario', async () => {
        reportingClock.tick(60000);
        throw new Error('precondition-failure-breadcrumb');
    });
});
