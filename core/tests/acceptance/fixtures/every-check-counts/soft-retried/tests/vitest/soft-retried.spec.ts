import type { TestContext } from 'vitest';
import { feature } from '#exempla';
import { attemptOf, testContext } from '../../../../support/test-context.ts';

feature('soft-retried', ({ scenario }) => {
    scenario('Soft failing on its first execution scenario', async function (this: unknown, first) {
        const { expect } = testContext(this, arguments) as TestContext;
        const attempt = attemptOf(this, arguments);

        first.given.met();

        if (attempt === 1) {
            expect.soft(1, 'first-execution-soft-failure-breadcrumb').toBe(2);
        }
    });
});
