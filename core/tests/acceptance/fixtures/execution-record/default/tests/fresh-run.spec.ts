import { feature } from '#exempla';

feature('fresh-run', ({ scenario }) => {
    scenario('A scenario', async ({ given }) => {
        given.met();
    });
});
