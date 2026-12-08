import { feature } from '#exempla';
import { logger } from '#utils/logger';
import { beforeAll } from '../../../../../../../adapters/harness/src/hooks.ts';

feature('feature-log', ({ scenario }) => {
    beforeAll(async () => {
        logger.info('feature-hook-breadcrumb');
    });

    scenario('A scenario', async ({ given }) => {
        given.met();
    });
});
