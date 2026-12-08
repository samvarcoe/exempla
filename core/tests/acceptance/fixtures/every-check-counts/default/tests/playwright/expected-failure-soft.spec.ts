import { expect } from '@playwright/test';
import { feature } from '#exempla';

feature('expected-failure-soft', ({ scenario }) => {
    scenario('Expected failure scenario', { annotation: { type: 'fail' } }, async ({ given }) => {
        given.met();
        expect.soft(1, 'expected-failure-breadcrumb').toBe(2);
    });
});
