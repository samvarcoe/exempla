import { feature } from '#exempla';
import { attemptOf } from '../../../support/test-context.ts';

feature('blocked-then-passes', ({ scenario }) => {
    scenario('Blocked then passing scenario', async function (this: unknown, { given }) {
        const attempt = attemptOf(this, arguments);

        if (attempt === 1) {
            throw new Error('first attempt throws before the precondition is met');
        }

        given.met();
    });
});
