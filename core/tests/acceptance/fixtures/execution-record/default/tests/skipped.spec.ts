import { feature } from '#exempla';

const { reportingClock } = globalThis as { reportingClock?: { tick(ms: number): void } };

if (!reportingClock) {
    throw new Error('reportingClock fake timer not found on globalThis');
}

const fetchFeatureFlags = async (): Promise<{ fallbackProvider: boolean }> => {
    return { fallbackProvider: false };
};

feature('skipped', ({ scenario }) => {
    scenario('Skipped scenario', async ({ given }) => {
        reportingClock.tick(60000);
        const flags = await fetchFeatureFlags();

        if (!flags.fallbackProvider) {
            given.unmet('declared-unmet-reason-breadcrumb');
        }
        given.met();
    });
});
