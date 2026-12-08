import { expect } from 'expect-webdriverio';
import { feature } from '#exempla';

feature('soft-then-throw', ({ scenario }) => {
    scenario('Soft failing then throwing scenario', async ({ given }) => {
        given.met();
        expect.soft('soft-failure-breadcrumb').toBe(2);
        throw new Error('test-failure-breadcrumb');
    });
});
