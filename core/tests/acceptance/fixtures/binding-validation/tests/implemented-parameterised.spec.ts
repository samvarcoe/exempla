import { feature } from '#exempla';

feature('implemented-parameterised', ({ scenario }) => {
    scenario.each({
        name: 'Parameterised',
        examples: [
            { name: 'first example' },
            { name: 'second example' },
        ],
        test: async ({ given }) => {
            given.met();
        },
    });
});
