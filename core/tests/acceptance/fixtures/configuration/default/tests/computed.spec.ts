import { feature } from '#exempla';

feature('computed', ({ scenario }) => {
    scenario('First scenario', async ({ given }) => {
        given.met();
    });

    scenario('Second scenario', async ({ given }) => {
        given.met();
    });
});
