import { expect } from '@playwright/test';
import { feature } from '#exempla';

feature('soft-then-times-out', ({ scenario }) => {
    scenario('Soft failing then timing out scenario', async ({ given }) => {
        given.met();
        expect.soft(1, 'soft-failure-breadcrumb').toBe(2);
        await new Promise(() => undefined);
    });
});
