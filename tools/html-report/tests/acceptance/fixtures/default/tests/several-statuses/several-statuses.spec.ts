import { feature } from '#exempla';

feature('several-statuses', ({ scenario }) => {
    scenario('Passing claim', async ({ given }) => {
        given.met();
    });

    scenario('Failing claim', async ({ given }) => {
        given.met();
        throw new Error('the claim does not hold');
    });

    scenario('Another passing claim', async ({ given }) => {
        given.met();
    });

    scenario('Skipped claim', async ({ given }) => {
        given.unmet('the claim does not apply here');
    });
});
