import { feature } from '#exempla';
import { logger } from '#utils/logger';
import { attemptOf } from '../../../support/test-context.ts';

feature('retried', ({ scenario }) => {
    scenario('Retried scenario', async function (this: unknown, { given }) {
        given.met();
        const attempt = attemptOf(this, arguments);

        if (attempt === 1) {
            logger.info('first-attempt-breadcrumb');
            throw new Error('first attempt fails');
        }

        logger.info('second-attempt-breadcrumb');
    });
});
