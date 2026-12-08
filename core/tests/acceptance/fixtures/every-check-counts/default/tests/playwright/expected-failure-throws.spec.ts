import { feature } from '#exempla';

feature('expected-failure-throws', ({ scenario }) => {
    scenario('Expected failure scenario', { annotation: { type: 'fail' } }, async ({ given }) => {
        given.met();
        throw new Error('expected-failure-breadcrumb');
    });
});
