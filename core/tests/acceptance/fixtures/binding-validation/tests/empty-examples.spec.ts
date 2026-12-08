import { feature } from '#exempla';

feature('empty-examples', ({ scenario }) => {
    scenario.each({
        name: 'Parameterised',
        examples: [],
        test: async () => {},
    });
});
