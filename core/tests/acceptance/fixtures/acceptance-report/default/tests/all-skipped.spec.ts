import { feature } from '#exempla';

feature('all-skipped', ({ scenario }) => {
    scenario('First skipped scenario', async ({ given }) => {
        given.unmet('all-skipped-first-reason-breadcrumb');
    });

    scenario('Second skipped scenario', async ({ given }) => {
        given.unmet('all-skipped-second-reason-breadcrumb');
    });
});
