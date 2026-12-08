import { feature } from '#exempla';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

// The file holds one test, so no other test's tick can land between its moments.
feature('several-spans', ({ scenario }) => {
    scenario('A scenario', ({ given, span }) => {
        given.met();
        span('Sign in', () => reportingClock.tick(1000));
        span('Fill the basket', () => reportingClock.tick(1000));
        span('Check out', () => reportingClock.tick(1000));
    });
});
