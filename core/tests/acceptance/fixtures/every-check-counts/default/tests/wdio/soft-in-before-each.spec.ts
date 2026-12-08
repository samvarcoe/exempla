import { expect } from 'expect-webdriverio';
import { feature } from '#exempla';
import { beforeEach } from '../../../../../../../../adapters/harness/src/hooks.ts';

feature('soft-in-before-each', ({ scenario }) => {
    beforeEach(async () => {
        expect.soft('hook-soft-failure-breadcrumb').toBe(2);
    });

    scenario('Passing scenario', async ({ given }) => {
        given.met();
    });
});
