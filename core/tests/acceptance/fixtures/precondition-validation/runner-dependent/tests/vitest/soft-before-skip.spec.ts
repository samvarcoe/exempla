import type { TestContext } from 'vitest';
import { feature } from '#exempla';
import { logger } from '#utils/logger';
import { testContext } from '../../../../support/test-context.ts';

feature('soft-before-skip', ({ scenario }) => {
    scenario('Soft assertion failing before a framework skip', async function (this: unknown, first) {
        const { expect, skip } = testContext(this, arguments) as TestContext;

        expect.soft(1, 'precondition-soft-failure-breadcrumb').toBe(2);
        skip('framework-skip-reason-breadcrumb');
        first.given.met();
        logger.info('post-skip-breadcrumb');
    });
});
