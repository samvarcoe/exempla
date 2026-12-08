import { feature } from '#exempla';

feature('bare', ({ scenario, rule }) => {
    scenario('Bare scenario', async ({ given }) => {
        given.met();
    });

    scenario.each({
        name: 'Bare parameterised scenario',
        examples: [{ name: 'only example' }],
        test: async ({ given }) => {
            given.met();
        },
    });

    rule('A bare rule', ({ scenario }) => {
        scenario('Bare rule scenario', async ({ given }) => {
            given.met();
        });
    });
});
