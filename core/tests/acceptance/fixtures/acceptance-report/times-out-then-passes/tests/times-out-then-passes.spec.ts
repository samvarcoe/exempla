import { feature } from '#exempla';
import { attemptOf } from '../../../support/test-context.ts';

feature('times-out-then-passes', ({ scenario }) => {
    scenario('Timing out then passing scenario', async function (this: unknown, { given }) {
        const attempt = attemptOf(this, arguments);
        given.met();

        if (attempt === 1) {
            await new Promise(() => undefined);
        }
    });
});
