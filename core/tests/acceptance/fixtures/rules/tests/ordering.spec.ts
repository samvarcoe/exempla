import { feature } from '#exempla';

feature('ordering', ({ rule }) => {
    rule('Second rule', ({ scenario }) => {
        scenario('Second scenario of the second rule', async ({ given }) => {
            given.met();
        });

        scenario('First scenario of the second rule', async ({ given }) => {
            given.met();
        });
    });

    rule('First rule', ({ scenario }) => {
        scenario('Second scenario of the first rule', async ({ given }) => {
            given.met();
        });

        scenario('First scenario of the first rule', async ({ given }) => {
            given.met();
        });
    });
});
