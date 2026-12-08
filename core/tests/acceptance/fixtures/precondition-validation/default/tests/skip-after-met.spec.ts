import { feature } from '#exempla';
import { getDriver } from '../../../../../../../adapters/driver/src/process-driver.ts';
import { nativeArguments } from '../../../support/test-context.ts';

feature('skip-after-met', ({ scenario }) => {
    scenario('Framework skip after the marker', async function (this: unknown, { given }) {
        given.met();
        getDriver().skip(nativeArguments(this, arguments));
    });
});
