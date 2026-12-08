import { feature } from '#exempla';

feature('unmatched-row', ({ scenario }) => {
    scenario.each({
        name: 'Parameterised',
        examples: [
            { name: 'first example' },
        ],
        test: async ({ given }) => {
            given.met();
        },
    });
});
