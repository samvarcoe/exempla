import { feature } from '#exempla';

feature('parameterised-sections-roll-up', ({ scenario }) => {
    scenario.each({
        name: 'A parameterised scenario',
        examples: [
            { name: 'first passing example', passes: true },
            { name: 'second passing example', passes: true },
            { name: 'third passing example', passes: true },
            { name: 'failing example', passes: false },
        ],
        test: async ({ given, example: { passes } }) => {
            given.met();

            if (!passes) {
                throw new Error('parameterised-sections-roll-up-failure-breadcrumb');
            }
        },
    });
});
