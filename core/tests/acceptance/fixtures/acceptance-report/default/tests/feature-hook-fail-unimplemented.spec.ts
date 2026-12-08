import { feature } from '#exempla';
import { beforeAll } from '../../../../../../../adapters/harness/src/hooks.ts';

feature('feature-hook-fail-unimplemented', ({ scenario }) => {
    beforeAll(async () => {
        throw new Error('feature-hook-fail-unimplemented-breadcrumb');
    });

    scenario('First scenario beneath the failing hook', async ({ given }) => {
        given.met();
    });

    // 'Unimplemented scenario' deliberately has no test.

    scenario('Second scenario beneath the failing hook', async ({ given }) => {
        given.met();
    });
});
