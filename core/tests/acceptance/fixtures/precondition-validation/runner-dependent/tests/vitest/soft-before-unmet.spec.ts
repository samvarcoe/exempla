import type { TestContext } from 'vitest';
import { feature } from '#exempla';
import { logger } from '#utils/logger';
import { testContext } from '../../../../support/test-context.ts';

feature('soft-before-unmet', ({ scenario }) => {
    scenario('Soft assertion failing before the precondition is declared unmet', async function (this: unknown, first) {
        const { expect } = testContext(this, arguments) as TestContext;

        expect.soft(1, 'precondition-soft-failure-breadcrumb').toBe(2);
        first.given.unmet('declared-unmet-reason-breadcrumb');
        logger.info('post-declaration-breadcrumb');
    });
});
