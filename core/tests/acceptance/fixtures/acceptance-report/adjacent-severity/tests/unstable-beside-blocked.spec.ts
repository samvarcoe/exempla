import { feature } from '#exempla';
import { attemptOf } from '../../../support/test-context.ts';

feature('unstable-beside-blocked', ({ scenario }) => {
    scenario('Failing then passing scenario', async function (this: unknown, { given }) {
        const attempt = attemptOf(this, arguments);
        given.met();

        if (attempt === 1) {
            throw new Error('first attempt fails');
        }
    });

    scenario('Blocked scenario', async () => {
        throw new Error('setup throws before the precondition is met');
    });
});
