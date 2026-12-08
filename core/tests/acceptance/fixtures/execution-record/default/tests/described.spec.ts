import { feature } from '#exempla';

feature('described', ({ scenario, rule }) => {
    scenario.each({
        name: 'Described scenario',
        examples: [{ name: 'only example' }],
        test: async ({ given }) => {
            given.met();
        },
    });

    rule('A described rule', ({ scenario }) => {
        scenario('Rule scenario', async ({ given }) => {
            given.met();
        });
    });
});
