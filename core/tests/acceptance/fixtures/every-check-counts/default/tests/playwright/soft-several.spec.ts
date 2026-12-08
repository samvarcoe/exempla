import { expect } from '@playwright/test';
import { feature } from '#exempla';

feature('soft-several', ({ scenario }) => {
    scenario('Soft failing several times scenario', async ({ given }) => {
        given.met();
        expect.soft(1, 'first-soft-failure-breadcrumb').toBe(2);
        expect.soft(1, 'second-soft-failure-breadcrumb').toBe(3);
    });
});
