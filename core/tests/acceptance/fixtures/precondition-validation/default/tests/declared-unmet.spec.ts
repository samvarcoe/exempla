import { feature } from '#exempla';
import { logger } from '#utils/logger';

const fetchFeatureFlags = async (): Promise<{ fallbackProvider: boolean }> => {
    return { fallbackProvider: false };
};

feature('declared-unmet', ({ scenario }) => {
    scenario('Precondition declared unmet', async ({ given }) => {
        const flags = await fetchFeatureFlags();

        if (!flags.fallbackProvider) {
            given.unmet('declared-unmet-reason-breadcrumb');
        }
        given.met();
        logger.info('post-declaration-breadcrumb');
    });
});
