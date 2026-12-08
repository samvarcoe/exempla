import { feature } from '#exempla';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

// One test per file: a file's tests share the process's fake clock, and run concurrently on some variants.
feature('declares-unmet', ({ scenario }) => {
    scenario('Claim that declares its precondition unmet', async ({ given }) => {
        reportingClock.tick(15);
        given.unmet('bank transfers are disabled in this environment');
    });
});
