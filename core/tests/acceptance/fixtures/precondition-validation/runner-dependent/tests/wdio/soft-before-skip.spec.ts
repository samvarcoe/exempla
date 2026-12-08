import { expect } from 'expect-webdriverio';
import { feature } from '#exempla';
import { logger } from '#utils/logger';
import { testContext } from '../../../../support/test-context.ts';

feature('soft-before-skip', ({ scenario }) => {
    scenario('Soft assertion failing before a framework skip', async function (this: unknown, first) {
        const context = testContext(this, arguments) as Mocha.Context;

        expect.soft('precondition-soft-failure-breadcrumb').toBe(2);
        context.skip();
        first.given.met();
        logger.info('post-skip-breadcrumb');
    });
});
