import { describe, it } from 'vitest';

describe('Skipping', () => {
    it('the test that skips itself partway through', (context) => {
        context.skip();

        // Unreachable on purpose: a framework that carried on past the skip would rule the test failed.
        throw new Error('the fixture test continued past its skip');
    });
});
