import { feature } from '#exempla';
import { logger } from '#utils/logger';

feature('log-in-span', ({ scenario }) => {
    scenario('A scenario', ({ given, span }) => {
        given.met();
        span('Check out', () => logger.info('log-in-span-breadcrumb'));
    });
});
