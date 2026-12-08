import { feature } from '#exempla';

feature('duplicate-parameterised', ({ scenario }) => {
    scenario.each({
        name: 'Parameterised',
        examples: [
            { name: 'first example' },
        ],
        test: async () => {},
    });
    scenario.each({
        name: 'Parameterised',
        examples: [
            { name: 'second example' },
        ],
        test: async () => {},
    });
});
