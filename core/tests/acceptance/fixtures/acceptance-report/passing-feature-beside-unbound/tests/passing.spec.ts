import { feature } from '#exempla';

feature('passing', ({ scenario }) => {
    scenario('Passing scenario', async ({ given }) => {
        given.met();
    });
});
