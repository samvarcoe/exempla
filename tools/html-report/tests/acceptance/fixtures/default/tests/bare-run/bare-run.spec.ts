import { feature } from '#exempla';

feature('bare-run', ({ scenario }) => {
    scenario('A claim', async ({ given }) => {
        given.met();
    });
});
