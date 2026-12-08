import { feature } from '#exempla';

feature('binding-failure', ({ scenario }) => {
    scenario('A claim', async ({ given }) => {
        given.met();
    });

    scenario('A claim the feature file does not make', async ({ given }) => {
        given.met();
    });
});
