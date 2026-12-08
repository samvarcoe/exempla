import { feature } from '#exempla';

feature('unmet-after-met', ({ scenario }) => {
    scenario('Declaring unmet after the marker', async ({ given }) => {
        given.met();
        given.unmet('declared-after-met-reason-breadcrumb');
    });
});
