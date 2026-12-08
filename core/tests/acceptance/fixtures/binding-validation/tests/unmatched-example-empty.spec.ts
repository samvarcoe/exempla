import { feature } from '#exempla';

feature('unmatched-example-empty', ({ scenario }) => {
    scenario.each({
        name: 'Parameterised',
        examples: [
            { name: '' },
        ],
        test: async () => {},
    });
});
