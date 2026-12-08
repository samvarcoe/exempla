import { feature } from '#exempla';

feature('feature-scenario-in-rule-parameterised', ({ scenario, rule }) => {
    rule('A business rule', () => {
        scenario.each({
            name: 'Parameterised scenario in rule',
            examples: [{ name: 'first example' }],
            test: async ({ given }) => {
                given.met();
            },
        });
    });
});
