import { feature } from '#exempla';
import { attemptOf } from '../../../support/test-context.ts';

feature('fails-twice', ({ scenario }) => {
    scenario('Failing twice scenario', async function (this: unknown, { given }) {
        const attempt = attemptOf(this, arguments);
        given.met();
        throw new Error(`attempt ${attempt} fails`);
    });
});
