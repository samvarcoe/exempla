import { describe, it } from 'vitest';

describe('Skipping', () => {
    it('the test that skips itself with a reason', (context) => {
        context.skip('the-skip-reason');
    });
});
