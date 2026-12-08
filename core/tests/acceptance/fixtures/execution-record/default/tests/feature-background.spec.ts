import { feature } from '#exempla';

feature('feature-background', ({ scenario, rule }) => {
    scenario('Top level scenario', async ({ given }) => {
        given.met();
    });

    rule('A business rule', ({ scenario }) => {
        scenario('Scenario in rule', async ({ given }) => {
            given.met();
        });
    });
});
