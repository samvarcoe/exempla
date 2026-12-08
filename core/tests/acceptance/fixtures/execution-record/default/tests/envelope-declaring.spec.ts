import { feature } from '#exempla';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

// The file holds one test, so no other test's tick can land between its moments.
feature('envelope-declaring', ({ scenario }) => {
    scenario('Declaring scenario', async ({ given }) => {
        reportingClock.tick(1000);
        given.unmet('envelope-declaring-reason');
    });
});
