import { feature } from '#exempla';
import { beforeAll } from '../../../../../../../adapters/harness/src/hooks.ts';

feature('feature-setup-fail', ({ scenario }) => {
    beforeAll(async () => {
        throw new Error('feature-setup-fail-breadcrumb');
    });

    scenario('First scenario beneath the failing hook', async ({ given }) => {
        given.met();
    });

    scenario('Second scenario beneath the failing hook', async ({ given }) => {
        given.met();
    });
});
