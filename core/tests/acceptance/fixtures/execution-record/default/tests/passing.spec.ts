import { feature } from '#exempla';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

feature('passing', ({ scenario }) => {
    scenario('Passing scenario', async ({ given }) => {
        reportingClock.tick(10000);
        given.met();
        reportingClock.tick(50000);
    });
});
