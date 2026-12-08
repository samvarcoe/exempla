import { feature } from '#exempla';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

feature('phases', ({ scenario }) => {
    scenario('Customer pays with a saved card', async ({ given }) => {
        reportingClock.tick(15);
        given.met();
        reportingClock.tick(25);
    });
});
