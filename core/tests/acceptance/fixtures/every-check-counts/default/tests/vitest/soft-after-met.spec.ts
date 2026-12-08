import type { TestContext } from 'vitest';
import { feature } from '#exempla';
import { testContext } from '../../../../support/test-context.ts';

feature('soft-after-met', ({ scenario }) => {
    scenario('Soft failing after met scenario', async function (this: unknown, first) {
        const { expect } = testContext(this, arguments) as TestContext;

        first.given.met();
        expect.soft(1, 'soft-failure-breadcrumb').toBe(2);
    });
});
