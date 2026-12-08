import { feature } from '#exempla';
import { attemptOf } from '../../../support/test-context.ts';

feature('times-out-then-skipped', ({ scenario }) => {
    scenario('Timing out then skipped scenario', async function (this: unknown, { given }) {
        const attempt = attemptOf(this, arguments);

        if (attempt === 2) {
            given.unmet('second attempt declares its precondition unmet');
            return;
        }

        given.met();
        await new Promise(() => undefined);
    });
});
