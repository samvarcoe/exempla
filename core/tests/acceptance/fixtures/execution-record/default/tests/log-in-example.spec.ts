import { feature } from '#exempla';
import { logger } from '#utils/logger';

feature('log-in-example', ({ scenario }) => {
    scenario.each({
        name: 'A logging parameterised scenario',
        examples: [
            { name: 'first example' },
            { name: 'second example' },
        ],
        test: async ({ given, example }) => {
            given.met();
            logger.info(`${example.name}-breadcrumb`);
        },
    });
});
