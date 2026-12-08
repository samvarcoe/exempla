import { feature } from '#exempla';
import { dieNow } from '../../../../../../../../core/tests/acceptance/fixtures/support/process-death.ts';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

feature('process-death', ({ rule }) => {
    rule('A rule the process dies in', ({ scenario }) => {
        scenario('Dying claim', async ({ given }) => {
            reportingClock.tick(15);
            given.met();
            reportingClock.tick(25);
            dieNow();
        });
    });
});
