import { feature } from '#exempla';
import { getDriver } from '../../../../../../../adapters/driver/src/process-driver.ts';
import { nativeArguments } from '../../../support/test-context.ts';

feature('skip-without-reason-before-met', ({ scenario }) => {
    scenario('Skipping without a reason before met scenario', async function (this: unknown, { given }) {
        getDriver().skip(nativeArguments(this, arguments));
        given.met();
    });
});
