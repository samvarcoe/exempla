import { expect } from '@playwright/test';
import { feature } from '#exempla';

feature('soft-then-throw', ({ scenario }) => {
    scenario('Soft failing then throwing scenario', async ({ given }) => {
        given.met();
        expect.soft(1, 'soft-failure-breadcrumb').toBe(2);
        throw new Error('test-failure-breadcrumb');
    });
});
