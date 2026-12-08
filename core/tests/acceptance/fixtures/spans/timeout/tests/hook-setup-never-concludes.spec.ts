import { feature } from '#exempla';
import { beforeAll } from '../../../../../../../adapters/harness/src/hooks.ts';

feature('hook-setup-never-concludes', ({ scenario, span }) => {
    beforeAll(async () => {
        await span('Start the payment stub', () => new Promise(() => undefined));
    });

    scenario('A scenario', async ({ given }) => {
        given.met();
    });
});
