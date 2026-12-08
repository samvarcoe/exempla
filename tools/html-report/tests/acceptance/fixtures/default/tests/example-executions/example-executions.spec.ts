import { feature } from '#exempla';
import { logger } from '#utils/logger';

feature('example-executions', ({ scenario }) => {
    scenario.each({
        name: 'A logging parameterised claim',
        examples: [{ name: 'first example' }, { name: 'second example' }],
        test: async ({ given, example }) => {
            given.met();
            logger.info(`${example.name}-breadcrumb`);
        },
    });
});
