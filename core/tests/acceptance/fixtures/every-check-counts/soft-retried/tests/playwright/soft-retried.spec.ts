import { expect } from '@playwright/test';
import { feature } from '#exempla';
import { attemptOf } from '../../../../support/test-context.ts';

feature('soft-retried', ({ scenario }) => {
    scenario('Soft failing on its first execution scenario', async function (this: unknown, { given }) {
        const attempt = attemptOf(this, arguments);

        given.met();

        if (attempt === 1) {
            expect.soft(1, 'first-execution-soft-failure-breadcrumb').toBe(2);
        }
    });
});
