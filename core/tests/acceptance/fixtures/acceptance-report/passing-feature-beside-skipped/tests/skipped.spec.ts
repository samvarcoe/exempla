import { feature } from '#exempla';

feature('skipped', ({ scenario }) => {
    scenario('Skipped scenario', async ({ given }) => {
        given.unmet('passing-feature-beside-skipped-reason-breadcrumb');
    });
});
