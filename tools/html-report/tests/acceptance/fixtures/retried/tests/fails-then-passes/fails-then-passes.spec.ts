import { feature } from '#exempla';
import { attemptOf } from '../../../../../../../../core/tests/acceptance/fixtures/support/test-context.ts';

feature('fails-then-passes', ({ scenario }) => {
    scenario('Failing then passing claim', async function (this: unknown, { given }) {
        const attempt = attemptOf(this, arguments);
        given.met();

        if (attempt === 1) {
            throw new Error('first attempt fails');
        }
    });
});
