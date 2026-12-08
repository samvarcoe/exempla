import { afterAll, afterEach, beforeAll, beforeEach, describe, it } from 'vitest';

const hooksRun: string[] = [];

describe('First suite', () => {
    beforeAll(() => {
        hooksRun.push('before all');
    });

    beforeEach(() => {
        hooksRun.push('before each');
    });

    afterEach(() => {
        hooksRun.push('after each');
    });

    afterAll(() => {
        hooksRun.push('after all');
    });

    it('the test with a shared name', () => {
        if (hooksRun.join(', ') !== 'before all, before each') {
            throw new Error(`Hooks that ran before the test: ${hooksRun.join(', ')}`);
        }
    });
});

describe('Second suite', () => {
    it('the test with a shared name', () => {
    });
});
