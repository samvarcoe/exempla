import { expect } from 'expect-webdriverio';
import { feature } from '#exempla';
import { logger } from '#utils/logger';

feature('soft-before-met', ({ scenario }) => {
    scenario('Soft assertion failing before the precondition is met', async ({ given }) => {
        expect.soft('precondition-soft-failure-breadcrumb').toBe(2);
        given.met();
        logger.info('post-marker-breadcrumb');
    });
});
