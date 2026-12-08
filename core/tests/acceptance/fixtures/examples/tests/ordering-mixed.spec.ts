import { feature } from '#exempla';

feature('ordering-mixed', ({ scenario }) => {
    scenario.each({
        name: 'Second parameterised scenario',
        examples: [
            { name: 'first beta example' },
            { name: 'second beta example' },
        ],
        test: async ({ given }) => {
            given.met();
        },
    });

    scenario('Second plain scenario', async ({ given }) => {
        given.met();
    });

    scenario.each({
        name: 'First parameterised scenario',
        examples: [
            { name: 'first alpha example' },
            { name: 'second alpha example' },
        ],
        test: async ({ given }) => {
            given.met();
        },
    });

    scenario('First plain scenario', async ({ given }) => {
        given.met();
    });
});
