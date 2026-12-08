import { feature } from '#exempla';

feature('skipped', ({ scenario }) => {
    scenario('Skipped scenario', async ({ given }) => {
        given.unmet('skipped-feature-beside-unbound-reason-breadcrumb');
    });
});
