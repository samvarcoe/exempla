import { feature } from '#exempla';

feature('tag-include', ({ scenario }) => {
    scenario.each({
        name: 'A parameterised scenario with tags',
        examples: [
            { name: 'first example' },
            { name: 'second example' },
        ],
        test: async ({ given }) => {
            given.met();
        },
    });
});
