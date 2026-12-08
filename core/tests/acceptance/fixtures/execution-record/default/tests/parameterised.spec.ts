import { feature } from '#exempla';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

feature('parameterised', ({ scenario }) => {
    scenario.each({
        name: 'A parameterised scenario',
        examples: [
            { name: 'first example', value: 1 },
            { name: 'second example', value: 2 },
        ],
        test: async ({ given }) => {
            given.met();
            reportingClock.tick(60000);
        },
    });
});
