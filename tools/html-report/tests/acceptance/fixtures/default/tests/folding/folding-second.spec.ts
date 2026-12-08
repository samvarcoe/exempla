import { feature } from '#exempla';

feature('folding-second', ({ scenario, rule }) => {
    scenario('Passing claim outside any rule', async ({ given }) => {
        given.met();
    });

    rule('A rule', ({ scenario }) => {
        scenario('Passing claim in a rule', async ({ given }) => {
            given.met();
        });
    });
});
