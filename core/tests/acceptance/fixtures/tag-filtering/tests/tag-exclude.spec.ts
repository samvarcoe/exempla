import { feature } from '#exempla';

feature('tag-exclude', ({ scenario }) => {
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
