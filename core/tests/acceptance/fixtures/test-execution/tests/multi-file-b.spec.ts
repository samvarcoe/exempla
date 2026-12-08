import { feature } from '#exempla';
import { getDriver } from '../../../../../../adapters/driver/src/process-driver.ts';
import { nativeArguments } from '../../support/test-context.ts';

feature('multi-file-b', ({ scenario }) => {
    scenario('The acceptance test is skipped', async function (this: unknown, { given }) {
        getDriver().skip(nativeArguments(this, arguments));
        given.met();
    });
});
