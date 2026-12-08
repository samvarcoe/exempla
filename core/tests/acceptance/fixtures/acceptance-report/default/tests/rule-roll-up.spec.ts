import { feature } from '#exempla';

feature('rule-roll-up', ({ rule }) => {
    rule('A rule of mixed statuses', ({ scenario }) => {
        scenario('Passing scenario', async ({ given }) => {
            given.met();
        });

        scenario('Blocked scenario', async () => {
            throw new Error('rule-roll-up-setup-breadcrumb');
        });

        scenario('Skipped scenario', async ({ given }) => {
            given.unmet('rule-roll-up-reason-breadcrumb');
        });
    });
});
