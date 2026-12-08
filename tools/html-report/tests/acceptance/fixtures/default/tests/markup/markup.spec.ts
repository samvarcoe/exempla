import { feature } from '#exempla';
import { logger } from '#utils/logger';

const markup = (site: string): string => `"'><img src=x onerror="window.injected='${site}'"><b>${site}</b>`;

feature('markup', ({ rule }) => {
    rule(markup('rule name'), ({ scenario }) => {
        scenario(markup('scenario name'), async ({ given, span }) => {
            given.met();
            logger.info(markup('log message'), { note: markup('log detail') });
            span(markup('span label'), () => undefined);
            throw new Error(markup('error message'));
        });

        scenario.each({
            name: 'Parameterised claim',
            examples: [{ name: markup('examples cell') }],
            test: async ({ given }) => {
                given.met();
            },
        });

        scenario('Declined claim', async ({ given }) => {
            given.unmet(markup('skip reason'));
        });
    });
});
