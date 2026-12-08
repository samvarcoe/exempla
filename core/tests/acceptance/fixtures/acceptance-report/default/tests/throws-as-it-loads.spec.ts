import { feature } from '#exempla';

throw new Error('throws-as-it-loads-breadcrumb');

feature('throws-as-it-loads', ({ scenario }) => {
    scenario('A scenario whose test file throws as it loads', async ({ given }) => {
        given.met();
    });
});
