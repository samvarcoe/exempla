import { expect } from '@playwright/test';
import { feature } from '#exempla';

feature('soft-after-met', ({ scenario }) => {
    scenario('Soft failing after met scenario', async ({ given }) => {
        given.met();
        expect.soft(1, 'soft-failure-breadcrumb').toBe(2);
    });
});
