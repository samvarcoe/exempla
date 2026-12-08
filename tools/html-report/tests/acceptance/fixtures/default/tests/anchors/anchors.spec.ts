import { feature } from '#exempla';

feature('anchors', ({ scenario, rule }) => {
    scenario('A scenario outside any rule', async ({ given }) => {
        given.met();
    });

    rule('A rule', ({ scenario }) => {
        scenario('A scenario under a rule', async ({ given }) => {
            given.met();
        });

        scenario.each({
            name: 'A parameterised scenario',
            examples: [{ name: 'only example' }],
            test: async ({ given }) => {
                given.met();
            },
        });
    });
});
