import { feature } from '#exempla';

feature('run-of-a-specification', ({ scenario }) => {
    scenario('First claim', async ({ given }) => {
        given.met();
    });

    scenario('Second claim', async ({ given }) => {
        given.met();
    });

    scenario('Claim in progress', async ({ given }) => {
        given.met();
    });
});
