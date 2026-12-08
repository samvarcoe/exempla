import { feature } from '#exempla';
import { logger } from '#utils/logger';
import { beforeAll } from '../../../../../../../../adapters/harness/src/hooks.ts';

feature('log-in-hook', ({ scenario }) => {
    beforeAll(async () => {
        logger.info('log-in-hook-breadcrumb');
    });

    scenario('A claim', async ({ given }) => {
        given.met();
    });
});
