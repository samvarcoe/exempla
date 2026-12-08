import { describe, it } from 'vitest';

describe('Contains failure', () => {
    it('the fixture test passes', () => {
    });

    it('the fixture test fails', () => {
        throw new Error('the fixture test failed deliberately');
    });
});
