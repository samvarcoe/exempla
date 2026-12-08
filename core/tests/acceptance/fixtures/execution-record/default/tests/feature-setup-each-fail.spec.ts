import { feature } from '#exempla';
import { beforeEach } from '../../../../../../../adapters/harness/src/hooks.ts';

feature('feature-setup-each-fail', ({ scenario }) => {
    beforeEach(async () => {
        throw new Error('feature-setup-each-fail-breadcrumb');
    });

    scenario('First scenario beneath the failing hook', async ({ given }) => {
        given.met();
    });

    scenario('Second scenario beneath the failing hook', async ({ given }) => {
        given.met();
    });
});
