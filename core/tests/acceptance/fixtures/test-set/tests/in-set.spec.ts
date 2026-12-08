import { feature } from '#exempla';

feature('in-set', ({ scenario }) => {
    scenario('A scenario bound from the test set', async ({ given }) => {
        given.met();
    });
});
