import { expect } from 'chai';
import { feature } from '#exempla';
import { getDriver } from '../../../../../../adapters/driver/src/process-driver.ts';
import { nativeArguments } from '../../support/test-context.ts';

feature('multiple', ({ scenario }) => {
    scenario('The acceptance test passes', async ({ given }) => {
        given.met();

        expect(true).to.equal(true);
    });

    scenario('The acceptance test fails', async ({ given }) => {
        given.met();

        expect(true).to.equal(false);
    });

    scenario('The acceptance test is skipped', async function (this: unknown, { given }) {
        getDriver().skip(nativeArguments(this, arguments));
        given.met();
    });
});
