import { expect } from 'expect-webdriverio';
import { logger } from '#utils/logger';
import { feature } from '#exempla';

feature('soft-before-met', ({ scenario }) => {
    scenario('Soft failing before met scenario', async ({ given }) => {
        expect.soft('setup-soft-failure-breadcrumb').toBe(2);
        given.met();
        logger.info('post-marker-breadcrumb');
    });
});
