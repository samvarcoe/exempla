import { feature } from '#exempla';
import { logger } from '#utils/logger';

feature('nested-span', ({ scenario }) => {
    scenario('A scenario', ({ given, span }) => {
        given.met();
        span('Sign in', ({ span }) => {
            span('Request a token', ({ span }) => {
                logger.info('nested-span-breadcrumb');
                span('Fetch the nonce', () => undefined);
            });
        });
    });
});
