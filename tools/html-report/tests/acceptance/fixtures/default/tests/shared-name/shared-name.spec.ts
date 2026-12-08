import { feature } from '#exempla';

feature('shared-name', ({ scenario, rule }) => {
    scenario('Shared name', async ({ given }) => {
        given.met();
    });

    rule('Shared name', ({ scenario }) => {
        scenario('A scenario under the rule', async ({ given }) => {
            given.met();
        });
    });
});
