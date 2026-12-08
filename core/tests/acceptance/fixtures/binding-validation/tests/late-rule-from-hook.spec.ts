import { feature } from '#exempla';
import { beforeAll } from '../../../../../../adapters/harness/src/hooks.ts';

feature('late-rule-from-hook', ({ scenario, rule, span }) => {
    beforeAll(async () => {
        await span('Register late', () => rule('Late rule', () => undefined));
    });

    scenario('Registering', async ({ given }) => {
        given.met();
    });
});
