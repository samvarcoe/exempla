import { feature } from '#exempla';
import { beforeEach } from '../../../../../../../adapters/harness/src/hooks.ts';

feature('feature-hook-each-fail-unimplemented', ({ scenario }) => {
    beforeEach(async () => {
        throw new Error('feature-hook-each-fail-unimplemented-breadcrumb');
    });

    scenario('First scenario beneath the failing hook', async ({ given }) => {
        given.met();
    });

    // 'Unimplemented scenario' deliberately has no test.

    scenario('Second scenario beneath the failing hook', async ({ given }) => {
        given.met();
    });
});
