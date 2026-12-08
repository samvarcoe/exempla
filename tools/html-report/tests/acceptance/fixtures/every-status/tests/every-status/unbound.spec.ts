import { feature } from '#exempla';

feature('unbound', ({ scenario }) => {
    scenario('Claim the run does not reach', async ({ given }) => {
        given.met();
    });
});
