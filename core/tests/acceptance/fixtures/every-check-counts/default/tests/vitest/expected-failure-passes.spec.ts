import type { TestContext } from 'vitest';
import { feature } from '#exempla';
import { testContext } from '../../../../support/test-context.ts';

feature('expected-failure-passes', ({ scenario }) => {
    scenario('Expected failure scenario', { fails: true }, async function (this: unknown, first) {
        const { expect } = testContext(this, arguments) as TestContext;

        first.given.met();
        expect(1).toBe(1);
    });
});
