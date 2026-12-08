import type { TestContext } from 'vitest';
import { feature } from '#exempla';
import { testContext } from '../../../../support/test-context.ts';

feature('soft-before-unmet', ({ scenario }) => {
    scenario('Soft failing before unmet scenario', async function (this: unknown, first) {
        const { expect } = testContext(this, arguments) as TestContext;

        expect.soft(1, 'setup-soft-failure-breadcrumb').toBe(2);
        first.given.unmet('declared-unmet-reason-breadcrumb');
    });
});
