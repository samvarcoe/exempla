import { feature } from '#exempla';
import { beforeAll } from '../../../../../../adapters/harness/src/hooks.ts';

feature('late-scenario-from-hook', ({ scenario, span }) => {
    beforeAll(async () => {
        await span('Register late', () => scenario('Late', async () => undefined));
    });

    scenario('Registering', async ({ given }) => {
        given.met();
    });
});
