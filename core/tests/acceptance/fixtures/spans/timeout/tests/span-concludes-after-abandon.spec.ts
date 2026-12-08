import { feature } from '#exempla';
import { afterEach } from '../../../../../../../adapters/harness/src/hooks.ts';
import { outlastingHook } from '../../../support/outlasting-hook.ts';

const { waitForHook, afterEach: releaseWork } = outlastingHook();

feature('span-concludes-after-abandon', ({ scenario }) => {
    afterEach(releaseWork);

    scenario('A scenario', async ({ given, span }) => {
        given.met();
        await span('Wait for the payment', () => waitForHook());
    });
});
