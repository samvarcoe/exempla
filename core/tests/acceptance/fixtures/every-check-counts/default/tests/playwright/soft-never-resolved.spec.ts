import { expect } from '@playwright/test';
import { feature } from '#exempla';

feature('soft-never-resolved', ({ scenario }) => {
    scenario('Soft failing without resolving the precondition scenario', async () => {
        expect.soft(1, 'soft-failure-breadcrumb').toBe(2);
    });
});
