import { feature } from '#exempla';
import { attemptOf } from '../../../support/test-context.ts';

feature('inconclusive-beside-unstable', ({ scenario }) => {
    scenario('Failing then passing scenario', async function (this: unknown, { given }) {
        const attempt = attemptOf(this, arguments);
        given.met();

        if (attempt === 1) {
            throw new Error('first attempt fails');
        }
    });

    scenario('Timing out scenario', async ({ given }) => {
        given.met();
        await new Promise(() => undefined);
    });
});
