import { feature } from '#exempla';
import { beforeAll } from '../../../../../../../adapters/harness/src/hooks.ts';

feature('rule-setup-fail', ({ scenario, rule }) => {
    scenario('Top level scenario', async ({ given }) => {
        given.met();
    });

    rule('A rule with a failing setup hook', ({ scenario }) => {
        beforeAll(async () => {
            throw new Error('rule-setup-fail-breadcrumb');
        });

        scenario('First scenario beneath the failing hook', async ({ given }) => {
            given.met();
        });

        scenario('Second scenario beneath the failing hook', async ({ given }) => {
            given.met();
        });
    });
});
