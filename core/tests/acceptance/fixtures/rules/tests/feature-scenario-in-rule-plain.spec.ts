import { feature } from '#exempla';

feature('feature-scenario-in-rule-plain', ({ scenario, rule }) => {
    rule('A business rule', () => {
        scenario('Scenario in rule', async ({ given }) => {
            given.met();
        });
    });
});
