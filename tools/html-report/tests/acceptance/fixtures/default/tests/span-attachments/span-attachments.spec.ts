import { feature } from '#exempla';
import { beforeAll } from '../../../../../../../../adapters/harness/src/hooks.ts';

feature('span-attachments', ({ rule, span }) => {
    beforeAll(async () => {
        await span('Start the payment stub', async () => undefined);
    });

    rule('A rule', ({ scenario, span }) => {
        beforeAll(async () => {
            await span('Register a saved card', async () => undefined);
        });

        scenario('Customer signs in', async ({ given, span }) => {
            given.met();
            span('Sign in', () => undefined);
        });
    });
});
