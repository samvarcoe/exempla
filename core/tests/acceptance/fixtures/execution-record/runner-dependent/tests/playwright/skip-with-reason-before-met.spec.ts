import { test } from '@playwright/test';
import { feature } from '#exempla';

feature('skip-with-reason-before-met', ({ scenario }) => {
    scenario('Skipping with a reason before met scenario', async ({ given }) => {
        test.skip(true, 'framework-skip-reason-breadcrumb');
        given.met();
    });
});
