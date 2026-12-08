import { feature } from '#exempla';

feature('step-arguments', ({ scenario }) => {
    scenario('A scenario with a data table and a typed doc string', async ({ given }) => {
        given.met();
    });

    scenario('A scenario with an untyped doc string', async ({ given }) => {
        given.met();
    });
});
