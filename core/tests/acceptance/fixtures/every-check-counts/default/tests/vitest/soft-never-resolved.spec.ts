import type { TestContext } from 'vitest';
import { feature } from '#exempla';
import { testContext } from '../../../../support/test-context.ts';

feature('soft-never-resolved', ({ scenario }) => {
    scenario('Soft failing without resolving the precondition scenario', async function (this: unknown) {
        const { expect } = testContext(this, arguments) as TestContext;

        expect.soft(1, 'soft-failure-breadcrumb').toBe(2);
    });
});
