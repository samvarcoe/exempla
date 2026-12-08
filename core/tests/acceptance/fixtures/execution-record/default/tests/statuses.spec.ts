import { feature } from '#exempla';

feature('statuses', ({ scenario }) => {
    scenario('Passing scenario', async ({ given }) => {
        given.met();
    });

    scenario('Failing scenario', async ({ given }) => {
        given.met();
        throw new Error('test-failure-breadcrumb');
    });

    scenario('Skipped scenario', async ({ given }) => {
        given.unmet('declared-unmet-reason-breadcrumb');
    });
});
