import type { TestContext } from 'vitest';
import { feature } from '#exempla';
import { testContext } from '../../../../support/test-context.ts';

feature('skip-with-reason-before-met', ({ scenario }) => {
    scenario('Skipping with a reason before met scenario', async function (this: unknown, first) {
        const { skip } = testContext(this, arguments) as TestContext;

        skip('framework-skip-reason-breadcrumb');
        first.given.met();
    });
});
