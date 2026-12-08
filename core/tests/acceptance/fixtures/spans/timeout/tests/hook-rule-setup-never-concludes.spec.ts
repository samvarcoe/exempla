import { feature } from '#exempla';
import { beforeAll } from '../../../../../../../adapters/harness/src/hooks.ts';

feature('hook-rule-setup-never-concludes', ({ rule }) => {
    rule('A rule', ({ scenario, span }) => {
        beforeAll(async () => {
            await span('Register a saved card', () => new Promise(() => undefined));
        });

        scenario('A scenario', async ({ given }) => {
            given.met();
        });
    });
});
