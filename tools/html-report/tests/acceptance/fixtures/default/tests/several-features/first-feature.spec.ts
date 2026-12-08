import { feature } from '#exempla';

feature('first-feature', ({ scenario }) => {
    scenario('First claim', async ({ given }) => {
        given.met();
    });

    scenario('Second claim', async ({ given }) => {
        given.met();
    });
});
