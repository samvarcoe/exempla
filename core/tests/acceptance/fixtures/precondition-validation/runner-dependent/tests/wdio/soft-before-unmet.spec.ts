import { expect } from 'expect-webdriverio';
import { feature } from '#exempla';
import { logger } from '#utils/logger';

feature('soft-before-unmet', ({ scenario }) => {
    scenario('Soft assertion failing before the precondition is declared unmet', async ({ given }) => {
        expect.soft('precondition-soft-failure-breadcrumb').toBe(2);
        given.unmet('declared-unmet-reason-breadcrumb');
        logger.info('post-declaration-breadcrumb');
    });
});
