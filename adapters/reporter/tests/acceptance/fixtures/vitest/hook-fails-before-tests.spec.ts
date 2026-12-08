import { beforeAll, describe, it } from 'vitest';

describe('Passing suite', () => {
    it('the test outside the failing suite passes', () => {
    });
});

describe('Failing suite', () => {
    beforeAll(() => {
        throw new Error('the hook failed deliberately');
    });

    it('the first test beneath the failing hook', () => {
    });

    it('the second test beneath the failing hook', () => {
    });
});
