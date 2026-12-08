import { feature } from '#exempla';

feature('missing-marker', ({ scenario }) => {
    scenario('Missing marker call', async () => {
        // Deliberately never calls given.met().
    });
});
