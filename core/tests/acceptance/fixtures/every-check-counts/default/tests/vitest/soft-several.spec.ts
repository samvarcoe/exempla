import type { TestContext } from 'vitest';
import { feature } from '#exempla';
import { testContext } from '../../../../support/test-context.ts';

feature('soft-several', ({ scenario }) => {
    scenario('Soft failing several times scenario', async function (this: unknown, first) {
        const { expect } = testContext(this, arguments) as TestContext;

        first.given.met();
        expect.soft(1, 'first-soft-failure-breadcrumb').toBe(2);
        expect.soft(1, 'second-soft-failure-breadcrumb').toBe(3);
    });
});
