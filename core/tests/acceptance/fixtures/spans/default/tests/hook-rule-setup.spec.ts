import { feature } from '#exempla';
import { beforeAll } from '../../../../../../../adapters/harness/src/hooks.ts';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

feature('hook-rule-setup', ({ rule }) => {
    rule('A rule', ({ scenario, span }) => {
        beforeAll(async () => {
            reportingClock.tick(1000);
            span('Register a saved card', () => reportingClock.tick(1000));
        });

        scenario('A scenario', async ({ given }) => {
            given.met();
        });
    });
});
