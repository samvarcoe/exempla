import { expect } from 'expect-webdriverio';
import { feature } from '#exempla';

feature('soft-never-resolved', ({ scenario }) => {
    scenario('Soft failing without resolving the precondition scenario', async () => {
        expect.soft('soft-failure-breadcrumb').toBe(2);
    });
});
