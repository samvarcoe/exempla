import { feature } from '#exempla';
import { logger } from '#utils/logger';

feature('test-log', ({ rule }) => {
    rule('A rule with a logging scenario', ({ scenario }) => {
        scenario('A logging rule scenario', async ({ given }) => {
            given.met();
            logger.info('rule-scenario-breadcrumb');
        });
    });
});
