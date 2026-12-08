import { feature } from '#exempla';

feature('second-feature', ({ scenario }) => {
    scenario('Failing claim', async ({ given }) => {
        given.met();
        throw new Error('the claim does not hold');
    });

    scenario('Passing claim', async ({ given }) => {
        given.met();
    });
});
