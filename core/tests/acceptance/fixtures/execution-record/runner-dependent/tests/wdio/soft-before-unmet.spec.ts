import { expect } from 'expect-webdriverio';
import { feature } from '#exempla';

feature('soft-before-unmet', ({ scenario }) => {
    scenario('Soft failing before unmet scenario', async ({ given }) => {
        expect.soft('setup-soft-failure-breadcrumb').toBe(2);
        given.unmet('declared-unmet-reason-breadcrumb');
    });
});
