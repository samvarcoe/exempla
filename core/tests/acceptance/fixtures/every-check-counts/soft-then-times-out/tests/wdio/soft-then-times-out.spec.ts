import { expect } from 'expect-webdriverio';
import { feature } from '#exempla';

feature('soft-then-times-out', ({ scenario }) => {
    scenario('Soft failing then timing out scenario', async ({ given }) => {
        given.met();
        expect.soft('soft-failure-breadcrumb').toBe(2);
        await new Promise(() => undefined);
    });
});
