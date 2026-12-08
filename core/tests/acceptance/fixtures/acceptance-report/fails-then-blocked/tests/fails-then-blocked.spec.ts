import { feature } from '#exempla';
import { attemptOf } from '../../../support/test-context.ts';

feature('fails-then-blocked', ({ scenario }) => {
    scenario('Failing then blocked scenario', async function (this: unknown, { given }) {
        const attempt = attemptOf(this, arguments);

        if (attempt === 2) {
            throw new Error('second attempt throws before the precondition is met');
        }

        given.met();
        throw new Error('first attempt fails');
    });
});
