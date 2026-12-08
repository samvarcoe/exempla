import { feature } from '#exempla';
import { getDriver } from '../../../../../../../adapters/driver/src/process-driver.ts';
import { nativeArguments } from '../../../support/test-context.ts';

feature('skip-after-met', ({ scenario }) => {
    scenario('Skipping after met scenario', async function (this: unknown, { given }) {
        given.met();
        getDriver().skip(nativeArguments(this, arguments));
    });
});
