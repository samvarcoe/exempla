import { feature } from '#exempla';

feature('duplicate-example-names-unmatched', ({ scenario }) => {
    scenario.each({
        name: 'Parameterised',
        examples: [
            { name: 'first example' },
            { name: 'unmatched example' },
            { name: 'unmatched example' },
        ],
        test: async () => {},
    });
});
