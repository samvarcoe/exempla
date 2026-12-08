import { feature } from '#exempla';

feature('passing-beside-skipped', ({ scenario }) => {
    scenario('Passing scenario', async ({ given }) => {
        given.met();
    });

    scenario('Skipped scenario', async ({ given }) => {
        given.unmet('passing-beside-skipped-reason-breadcrumb');
    });
});
