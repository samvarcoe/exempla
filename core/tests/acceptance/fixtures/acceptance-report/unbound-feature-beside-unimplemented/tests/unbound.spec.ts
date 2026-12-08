import { feature } from '#exempla';

throw new Error('unbound-feature-beside-unimplemented-breadcrumb');

feature('unbound', ({ scenario }) => {
    scenario('Scenario the run binds no test to', async ({ given }) => {
        given.met();
    });
});
