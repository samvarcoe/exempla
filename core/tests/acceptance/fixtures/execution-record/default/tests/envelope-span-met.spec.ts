import { feature } from '#exempla';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

// The file holds one test, so no other test's tick can land between its moments.
feature('envelope-span-met', ({ scenario }) => {
    scenario('Meeting scenario', ({ given, span }) => {
        reportingClock.tick(1000);
        span('Meet the precondition', () => {
            reportingClock.tick(1000);
            given.met();
            reportingClock.tick(1000);
        });
    });
});
