import { feature } from '#exempla';

feature('rules-only', ({ rule }) => {
    rule('A reporting rule', ({ scenario }) => {
        scenario('First rule scenario', async ({ given }) => {
            given.met();
        });

        scenario('Second rule scenario', async ({ given }) => {
            given.met();
        });
    });
});
