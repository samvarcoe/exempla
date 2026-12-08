import { feature } from '#exempla';
import { logger } from '#utils/logger';
import { beforeEach } from '../../../../../../../adapters/harness/src/hooks.ts';

feature('before-each-log', ({ scenario }) => {
    beforeEach(async () => {
        logger.info('before-each-hook-breadcrumb');
    });

    scenario('A scenario', async ({ given }) => {
        given.met();
    });
});
