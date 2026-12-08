import { feature } from '#exempla';
import { logger } from '#utils/logger';
import { dieNow } from '../../../support/process-death.ts';

feature('process-death', ({ rule }) => {
    rule('A rule the process dies in', ({ scenario }) => {
        scenario('Dying scenario', async ({ given }) => {
            given.met();
            logger.info('process-death-breadcrumb');
            dieNow();
        });
    });
});
