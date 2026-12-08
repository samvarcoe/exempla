import { feature } from '#exempla';
import { afterEach } from '../../../../../../../adapters/harness/src/hooks.ts';
import { outlastingHook } from '../../../support/outlasting-hook.ts';

const { waitForHook, afterEach: releaseTestFunction } = outlastingHook();

feature('rule-scenario', ({ rule }) => {
    rule('Timing out rule', ({ scenario }) => {
        afterEach(releaseTestFunction);

        scenario('Timing out scenario', async ({ given }) => {
            given.met();
            await waitForHook();
        });
    });
});
