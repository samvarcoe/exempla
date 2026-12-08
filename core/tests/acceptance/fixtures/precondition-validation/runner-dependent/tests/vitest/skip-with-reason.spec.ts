import type { TestContext } from 'vitest';
import { feature } from '#exempla';
import { logger } from '#utils/logger';
import { testContext } from '../../../../support/test-context.ts';

feature('skip-with-reason', ({ scenario }) => {
    scenario('Framework skip with a reason', async function (this: unknown, first) {
        const { skip } = testContext(this, arguments) as TestContext;

        skip('framework-skip-reason-breadcrumb');
        first.given.met();
        logger.info('post-skip-breadcrumb');
    });
});
