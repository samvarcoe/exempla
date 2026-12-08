import { expect } from 'expect-webdriverio';
import { feature } from '#exempla';

feature('soft-several', ({ scenario }) => {
    scenario('Soft failing several times scenario', async ({ given }) => {
        given.met();
        expect.soft('first-soft-failure-breadcrumb').toBe(2);
        expect.soft('second-soft-failure-breadcrumb').toBe(3);
    });
});
