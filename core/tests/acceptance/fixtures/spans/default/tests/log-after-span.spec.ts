import { feature } from '#exempla';
import { logger } from '#utils/logger';

feature('log-after-span', ({ scenario }) => {
    scenario('A scenario', ({ given, span }) => {
        given.met();
        span('Check out', () => undefined);
        logger.info('log-after-span-breadcrumb');
    });
});
