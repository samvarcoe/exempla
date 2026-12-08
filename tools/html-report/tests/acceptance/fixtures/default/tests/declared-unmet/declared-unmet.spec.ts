import { feature } from '#exempla';

feature('declared-unmet', ({ scenario }) => {
    scenario('Customer pays by bank transfer', async ({ given }) => {
        given.unmet('bank transfers are disabled in this environment');
    });
});
