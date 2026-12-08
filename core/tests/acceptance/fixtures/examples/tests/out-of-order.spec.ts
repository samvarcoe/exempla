import { feature } from '#exempla';

feature('out-of-order', ({ scenario }) => {
    scenario.each({
        name: 'A parameterised scenario',
        examples: [
            { name: 'third example' },
            { name: 'first example' },
            { name: 'second example' },
        ],
        test: async ({ given }) => {
            given.met();
        },
    });
});
