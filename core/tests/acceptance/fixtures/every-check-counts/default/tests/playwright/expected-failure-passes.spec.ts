import { expect } from '@playwright/test';
import { feature } from '#exempla';

feature('expected-failure-passes', ({ scenario }) => {
    scenario('Expected failure scenario', { annotation: { type: 'fail' } }, async ({ given }) => {
        given.met();
        expect(1).toBe(1);
    });
});
