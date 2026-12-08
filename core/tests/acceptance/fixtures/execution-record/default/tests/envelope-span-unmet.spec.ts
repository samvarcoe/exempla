import { feature } from '#exempla';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

// The file holds one test, so no other test's tick can land between its moments.
feature('envelope-span-unmet', ({ scenario }) => {
    scenario('Declining scenario', ({ given, span }) => {
        reportingClock.tick(1000);
        span('Decline the precondition', () => {
            reportingClock.tick(1000);
            given.unmet('envelope-span-reason');
        });
    });
});
