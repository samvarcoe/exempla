import { feature } from '#exempla';

feature('unrecognised-parameterised', ({ scenario }) => {
    scenario.each({
        name: 'Non-existent parameterised',
        examples: [
            { name: 'first example' },
        ],
        test: async () => {},
    });
});
