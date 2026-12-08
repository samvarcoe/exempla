import { feature } from '#exempla';

feature('mixed-selection', ({ scenario }) => {
    scenario('Included implemented scenario', async ({ given }) => {
        given.met();
    });

    scenario('Excluded implemented scenario', async ({ given }) => {
        given.met();
    });
});
