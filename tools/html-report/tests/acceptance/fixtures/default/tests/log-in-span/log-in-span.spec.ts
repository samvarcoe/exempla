import { feature } from '#exempla';
import { logger } from '#utils/logger';

feature('log-in-span', ({ scenario }) => {
    scenario('A claim logging in a span', async ({ given, span }) => {
        given.met();
        span('Sign in', () => {
            logger.info('log-in-span-breadcrumb');
        });
    });
});
