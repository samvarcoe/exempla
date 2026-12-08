import { feature } from '#exempla';

feature('each-without-rows', ({ scenario }) => {
    scenario.each({
        name: 'Implemented',
        examples: [
            { name: 'first example' },
        ],
        test: async ({ given }) => {
            given.met();
        },
    });
});
