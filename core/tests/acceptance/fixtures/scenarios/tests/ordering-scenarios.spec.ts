import { feature } from '#exempla';

feature('ordering-scenarios', ({ scenario }) => {
    scenario('Third scenario', async ({ given }) => {
        given.met();
    });

    scenario('First scenario', async ({ given }) => {
        given.met();
    });

    scenario('Second scenario', async ({ given }) => {
        given.met();
    });
});
