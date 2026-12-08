import { feature } from '#exempla';

feature('excluded-rule', ({ scenario, rule }) => {
    scenario('Anchor scenario', async ({ given }) => {
        given.met();
    });

    rule('A fully filtered rule', ({ scenario }) => {
        scenario('Filtered rule scenario', async ({ given }) => {
            given.met();
        });
    });
});
