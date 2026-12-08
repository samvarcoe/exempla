import { feature } from '#exempla';

feature('inside-and-outside-a-rule', ({ scenario, rule }) => {
    scenario('Passing scenario outside the rule', async ({ given }) => {
        given.met();
    });

    rule('A failing rule', ({ scenario }) => {
        scenario('Failing scenario in the rule', async ({ given }) => {
            given.met();
            throw new Error('inside-a-rule-failure-breadcrumb');
        });
    });
});
