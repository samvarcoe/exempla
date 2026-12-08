import { feature } from '#exempla';
import { beforeEach } from '../../../../../../../adapters/harness/src/hooks.ts';

feature('rule-setup-each-fail', ({ scenario, rule }) => {
    scenario('Top level scenario', async ({ given }) => {
        given.met();
    });

    rule('A rule with a failing setup hook', ({ scenario }) => {
        beforeEach(async () => {
            throw new Error('rule-setup-each-fail-breadcrumb');
        });

        scenario('First scenario beneath the failing hook', async ({ given }) => {
            given.met();
        });

        scenario('Second scenario beneath the failing hook', async ({ given }) => {
            given.met();
        });
    });
});
