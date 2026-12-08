import { feature } from '#exempla';

feature('error-after-met', ({ scenario }) => {
    scenario('Error after the precondition is met', async ({ given }) => {
        given.met();

        throw new Error('post-marker-failure-breadcrumb');
    });
});
