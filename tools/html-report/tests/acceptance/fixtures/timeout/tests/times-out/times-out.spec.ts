import { feature } from '#exempla';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

feature('times-out', ({ scenario }) => {
    scenario('Timing out claim', async ({ given }) => {
        given.met();
        reportingClock.tick(40);
        await new Promise(() => undefined);
    });
});
