import type { TestContext } from 'vitest';
import { feature } from '#exempla';
import { testContext } from '../../../../support/test-context.ts';

feature('expected-failure-soft', ({ scenario }) => {
    scenario('Expected failure scenario', { fails: true }, async function (this: unknown, first) {
        const { expect } = testContext(this, arguments) as TestContext;

        first.given.met();
        expect.soft(1, 'expected-failure-breadcrumb').toBe(2);
    });
});
