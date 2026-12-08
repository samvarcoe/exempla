import { feature } from '#exempla';

feature('expected-failure-throws', ({ scenario }) => {
    scenario('Expected failure scenario', { fails: true }, async ({ given }) => {
        given.met();
        throw new Error('expected-failure-breadcrumb');
    });
});
