import { feature } from '#exempla';
import { attemptOf } from '../../../support/test-context.ts';

feature('fails-then-skipped', ({ scenario }) => {
    scenario('Failing then skipped scenario', async function (this: unknown, { given }) {
        const attempt = attemptOf(this, arguments);

        if (attempt === 2) {
            given.unmet('second attempt declares its precondition unmet');
            return;
        }

        given.met();
        throw new Error('first attempt fails');
    });
});
