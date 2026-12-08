import { feature } from '#exempla';

// 'second example' deliberately has no test.
feature('partially-implemented', ({ scenario }) => {
    scenario.each({
        name: 'A parameterised scenario',
        examples: [
            { name: 'first example' },
            { name: 'third example' },
        ],
        test: async ({ given }) => {
            given.met();
        },
    });
});
