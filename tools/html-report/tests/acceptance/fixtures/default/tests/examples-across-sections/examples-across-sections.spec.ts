import { feature } from '#exempla';

feature('examples-across-sections', ({ scenario }) => {
    scenario.each({
        name: 'Parameterised claim',
        examples: [
            { name: 'passes in the first section', outcome: 'passes' },
            { name: 'fails in the first section', outcome: 'fails' },
            { name: 'passes in the second section', outcome: 'passes' },
            { name: 'skips in the second section', outcome: 'skips' },
        ],
        test: async ({ given, example }) => {
            if (example.outcome === 'skips') {
                given.unmet('the example does not apply here');
            }
            given.met();

            if (example.outcome === 'fails') {
                throw new Error('the example does not hold');
            }
        },
    });
});
