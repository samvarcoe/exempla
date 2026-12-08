import { feature } from '#exempla';

feature('matching-rows', ({ scenario }) => {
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
