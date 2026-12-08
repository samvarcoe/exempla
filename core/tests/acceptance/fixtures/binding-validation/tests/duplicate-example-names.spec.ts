import { feature } from '#exempla';

feature('duplicate-example-names', ({ scenario }) => {
    scenario.each({
        name: 'Parameterised',
        examples: [
            { name: 'first example' },
            { name: 'first example' },
            { name: 'second example' },
            { name: 'second example' },
        ],
        test: async () => {},
    });
});
