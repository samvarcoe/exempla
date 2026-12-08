import { expect } from '@playwright/test';
import { logger, feature } from '#exempla';

feature('soft-before-met', ({ scenario }) => {
    scenario('Soft failing before met scenario', async ({ given }) => {
        expect.soft(1, 'setup-soft-failure-breadcrumb').toBe(2);
        given.met();
        logger.info('post-marker-breadcrumb');
    });
});
