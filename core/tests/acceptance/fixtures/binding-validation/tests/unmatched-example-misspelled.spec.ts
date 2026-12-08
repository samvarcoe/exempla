import { feature } from '#exempla';

feature('unmatched-example-misspelled', ({ scenario }) => {
    scenario.each({
        name: 'Parameterised',
        examples: [
            { name: 'frist example' },
            { name: 'secodn example' },
        ],
        test: async () => {},
    });
});
