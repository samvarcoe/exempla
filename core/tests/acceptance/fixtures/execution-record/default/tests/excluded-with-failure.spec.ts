import { feature } from '#exempla';

feature('excluded-with-failure', ({ scenario }) => {
    scenario('A scenario the feature file does not declare', async ({ given }) => {
        given.met();
    });
});
