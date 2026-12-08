import { describe, it } from 'vitest';

let attempts = 0;

describe('Fails once', () => {
    it('the fixture test fails once and then passes', () => {
        attempts += 1;

        if (attempts === 1) {
            throw new Error('the fixture test failed on its first attempt');
        }
    });
});
