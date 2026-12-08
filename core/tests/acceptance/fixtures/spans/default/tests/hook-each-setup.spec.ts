import { feature } from '#exempla';
import { beforeEach } from '../../../../../../../adapters/harness/src/hooks.ts';

feature('hook-each-setup', ({ scenario, span }) => {
    beforeEach(async () => {
        span('Reset the basket store', () => undefined);
    });

    scenario('First scenario', async ({ given }) => {
        given.met();
    });

    scenario('Second scenario', async ({ given }) => {
        given.met();
    });
});
