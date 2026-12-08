import { expect } from 'expect-webdriverio';
import { feature } from '#exempla';
import { attemptOf } from '../../../../support/test-context.ts';

feature('soft-retried', ({ scenario }) => {
    scenario('Soft failing on its first execution scenario', async function (this: unknown, first) {
        const attempt = attemptOf(this, arguments);

        first.given.met();

        if (attempt === 1) {
            expect.soft('first-execution-soft-failure-breadcrumb').toBe(2);
        }
    });
});
