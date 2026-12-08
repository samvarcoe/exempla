import { feature } from '#exempla';

feature('awaited', ({ scenario }) => {
    scenario('Awaited scenario', async ({ given }) => {
        given.met();
    });

    scenario('Other scenario', async ({ given }) => {
        given.met();
    });
});
