import { feature } from '#exempla';

feature('duplicate-mixed', ({ scenario }) => {
    scenario('Parameterised', async () => {});
    scenario.each({
        name: 'Parameterised',
        examples: [
            { name: 'first example' },
        ],
        test: async () => {},
    });
});
