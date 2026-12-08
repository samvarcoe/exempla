import { feature } from '#exempla';

feature('parameterised-steps', ({ scenario }) => {
    scenario.each({
        name: 'A parameterised scenario with steps',
        examples: [
            { name: 'an empty value', value: '' },
            { name: 'an oversized value', value: 'x'.repeat(100) },
        ],
        test: async ({ given }) => {
            given.met();
        },
    });
});
