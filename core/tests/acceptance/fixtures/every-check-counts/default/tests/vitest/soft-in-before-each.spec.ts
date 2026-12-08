import type { TestContext } from 'vitest';
import { feature } from '#exempla';
import { beforeEach } from '../../../../../../../../adapters/harness/src/hooks.ts';

feature('soft-in-before-each', ({ scenario }) => {
    beforeEach(async (context) => {
        (context as TestContext).expect.soft(1, 'hook-soft-failure-breadcrumb').toBe(2);
    });

    scenario('Passing scenario', async ({ given }) => {
        given.met();
    });
});
