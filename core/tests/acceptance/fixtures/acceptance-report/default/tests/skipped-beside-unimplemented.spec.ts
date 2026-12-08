import { feature } from '#exempla';

feature('skipped-beside-unimplemented', ({ scenario }) => {
    scenario('Skipped scenario', async ({ given }) => {
        given.unmet('skipped-beside-unimplemented-reason-breadcrumb');
    });

    // 'Unimplemented scenario' deliberately has no test.
});
