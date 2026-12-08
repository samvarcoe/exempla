import { feature } from '#exempla';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

// One test per file: a file's tests share the process's fake clock, and run concurrently on some variants.
feature('throws-before-met', ({ scenario }) => {
    scenario('Claim that throws before its precondition is met', async () => {
        reportingClock.tick(15);
        throw new Error('the payment stub is unreachable');
    });
});
