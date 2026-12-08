import { feature } from '#exempla';

feature('parameterised-roll-up', ({ scenario }) => {
    scenario.each({
        name: 'A parameterised scenario',
        examples: [
            { name: 'passing example', passes: true },
            { name: 'failing example', passes: false },
        ],
        test: async ({ given, example: { passes } }) => {
            given.met();

            if (!passes) {
                throw new Error('parameterised-roll-up-failure-breadcrumb');
            }
        },
    });
});
