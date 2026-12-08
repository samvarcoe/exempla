import { feature } from '#exempla';
import { beforeAll } from '../../../../../../../adapters/harness/src/hooks.ts';

feature('rule-hook-fail-unimplemented', ({ rule }) => {
    rule('A rule with a failing setup hook', ({ scenario }) => {
        beforeAll(async () => {
            throw new Error('rule-hook-fail-unimplemented-breadcrumb');
        });

        scenario('First scenario beneath the failing hook', async ({ given }) => {
            given.met();
        });

        // 'Unimplemented scenario' deliberately has no test.

        scenario('Second scenario beneath the failing hook', async ({ given }) => {
            given.met();
        });
    });
});
