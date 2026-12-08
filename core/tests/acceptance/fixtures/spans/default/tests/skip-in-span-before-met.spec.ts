import { feature } from '#exempla';
import { getDriver } from '../../../../../../../adapters/driver/src/process-driver.ts';
import { nativeArguments } from '../../../support/test-context.ts';

feature('skip-in-span-before-met', ({ scenario }) => {
    scenario('A scenario', function (this: unknown, { given, span }) {
        span('Skip', () => getDriver().skip(nativeArguments(this, arguments)));
        given.met();
    });
});
