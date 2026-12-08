import { feature } from '#exempla';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

reportingClock.tick(1000);

feature('envelope-outside', ({ scenario }) => {
    scenario('Top level scenario', async ({ given }) => {
        given.met();
    });
});
