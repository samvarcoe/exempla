import { expect } from 'expect-webdriverio';
import { feature } from '#exempla';

feature('soft-after-met', ({ scenario }) => {
    scenario('Soft failing after met scenario', async ({ given }) => {
        given.met();
        expect.soft('soft-failure-breadcrumb').toBe(2);
    });
});
