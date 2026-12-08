import { test } from '@playwright/test';
import { logger, feature } from '#exempla';

feature('skip-with-reason', ({ scenario }) => {
    scenario('Framework skip with a reason', async ({ given }) => {
        test.skip(true, 'framework-skip-reason-breadcrumb');
        given.met();
        logger.info('post-skip-breadcrumb');
    });
});
