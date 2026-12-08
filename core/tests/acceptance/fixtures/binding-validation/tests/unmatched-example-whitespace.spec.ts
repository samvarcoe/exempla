import { feature } from '#exempla';

feature('unmatched-example-whitespace', ({ scenario }) => {
    scenario.each({
        name: 'Parameterised',
        examples: [
            { name: '   ' },
        ],
        test: async () => {},
    });
});
