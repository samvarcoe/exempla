import { feature } from '#exempla';
import { afterEach } from '../../../../../../../adapters/harness/src/hooks.ts';
import { outlastingHook } from '../../../support/outlasting-hook.ts';

const { waitForHook, afterEach: releaseTestFunction } = outlastingHook();

feature('rule-example', ({ rule }) => {
    rule('Timing out rule', ({ scenario }) => {
        afterEach(releaseTestFunction);

        scenario.each({
            name: 'Timing out parameterised scenario',
            examples: [{ name: 'Timing out example' }],
            test: async ({ given }) => {
                given.met();
                await waitForHook();
            },
        });
    });
});
