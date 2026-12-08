import { expect } from '@playwright/test';
import { feature } from '#exempla';

feature('soft-before-unmet', ({ scenario }) => {
    scenario('Soft failing before unmet scenario', async ({ given }) => {
        expect.soft(1, 'setup-soft-failure-breadcrumb').toBe(2);
        given.unmet('declared-unmet-reason-breadcrumb');
    });
});
