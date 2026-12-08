import { feature } from '#exempla';

feature('no-expression', ({ scenario }) => {
    scenario('Included by scenario tag', async ({ given }) => {
        given.met();
    });
});
