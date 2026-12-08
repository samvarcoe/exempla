import { expect } from '@playwright/test';
import { logger, feature } from '#exempla';

feature('soft-before-met', ({ scenario }) => {
    scenario('Soft assertion failing before the precondition is met', async ({ given }) => {
        expect.soft(1, 'precondition-soft-failure-breadcrumb').toBe(2);
        given.met();
        logger.info('post-marker-breadcrumb');
    });
});
