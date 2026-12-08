import { feature } from '#exempla';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

feature('ended-entries', ({ rule }) => {
    rule('A rule', ({ scenario }) => {
        scenario('Customer signs in', async ({ given, span }) => {
            given.met();
            reportingClock.tick(10);
            span('Sign in', () => {
                reportingClock.tick(20);
            });
            reportingClock.tick(30);
        });
    });
});
