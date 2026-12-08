import { expect } from '@playwright/test';
import { logger, feature } from '#exempla';

feature('soft-before-unmet', ({ scenario }) => {
    scenario('Soft assertion failing before the precondition is declared unmet', async ({ given }) => {
        expect.soft(1, 'precondition-soft-failure-breadcrumb').toBe(2);
        given.unmet('declared-unmet-reason-breadcrumb');
        logger.info('post-declaration-breadcrumb');
    });
});
