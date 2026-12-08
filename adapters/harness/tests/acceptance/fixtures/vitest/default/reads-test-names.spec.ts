import { describe, it } from 'vitest';
import { testName } from '../../../../../src/hooks.ts';

const register = (name: string): void => {
    it(name, (context) => {
        if (testName(context) !== name) {
            throw new Error(`the harness named "${testName(context)}" for the test "${name}"`);
        }
    });
};

describe('Outer suite', () => {
    register('the outer test');

    describe('Inner suite', () => {
        register('the inner test');

        describe('Doubly nested suite', () => {
            register('the doubly nested test');
        });
    });
});
