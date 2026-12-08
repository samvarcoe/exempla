import { feature } from '#exempla';
import { beforeEach } from '../../../../../../../adapters/harness/src/hooks.ts';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

// The hook moves the clock between executions, outside every one. So an interval read from anything
// but a scope's executions differs from one read from them.
feature('scope-intervals', ({ scenario, rule }) => {
    beforeEach(async () => {
        reportingClock.tick(1000);
    });

    scenario('Top level scenario', async ({ given }) => {
        given.met();
        reportingClock.tick(100);
    });

    rule('A timed rule', ({ scenario }) => {
        scenario('First rule scenario', async ({ given }) => {
            given.met();
            reportingClock.tick(100);
        });

        scenario('Second rule scenario', async ({ given }) => {
            given.met();
            reportingClock.tick(100);
        });
    });
});
