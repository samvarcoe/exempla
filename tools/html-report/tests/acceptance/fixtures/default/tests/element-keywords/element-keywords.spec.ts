import { feature } from '#exempla';

feature('element-keywords', ({ scenario, rule }) => {
    scenario('An example', async ({ given }) => {
        given.met();
    });

    scenario.each({
        name: 'A scenario template',
        examples: [{ name: 'only example' }],
        test: async ({ given }) => {
            given.met();
        },
    });

    rule('A rule', ({ scenario }) => {
        scenario.each({
            name: 'A scenario outline',
            examples: [{ name: 'other example' }],
            test: async ({ given }) => {
                given.met();
            },
        });
    });
});
