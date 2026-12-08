import { feature } from '#exempla';
import { beforeAll } from '../../../../../../../adapters/harness/src/hooks.ts';
import { logger } from '#utils/logger';

feature('log-in-feature-span', ({ scenario, span }) => {
    beforeAll(async () => {
        span('Start the payment stub', () => logger.info('log-in-feature-span-breadcrumb'));
    });

    scenario('A scenario', async ({ given }) => {
        given.met();
    });
});
