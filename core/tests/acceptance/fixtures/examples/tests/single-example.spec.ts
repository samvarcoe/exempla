import { feature } from '#exempla';

feature('single-example', ({ scenario }) => {
    scenario.each({
        name: 'A scenario with a single example',
        examples: [
            { name: 'only example' },
        ],
        test: async ({ given }) => {
            given.met();
        },
    });
});
