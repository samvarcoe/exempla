import { expect, test } from '@playwright/test';
import { logger, feature } from '#exempla';

feature('soft-before-skip', ({ scenario }) => {
    scenario('Soft assertion failing before a framework skip', async ({ given }) => {
        expect.soft(1, 'precondition-soft-failure-breadcrumb').toBe(2);
        test.skip(true, 'framework-skip-reason-breadcrumb');
        given.met();
        logger.info('post-skip-breadcrumb');
    });
});
