import { feature } from '#exempla';
import { afterEach } from '../../../../../../../adapters/harness/src/hooks.ts';

feature('after-each-throws', ({ scenario }) => {
    afterEach(async () => {
        throw new Error('after-each-throws-breadcrumb');
    });

    scenario('Passing scenario', async ({ given }) => {
        given.met();
    });
});
