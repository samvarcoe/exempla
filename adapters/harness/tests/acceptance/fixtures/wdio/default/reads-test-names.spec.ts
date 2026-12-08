import { testName } from '../../../../../src/hooks.ts';

const register = (name: string): void => {
    it(name, function () {
        if (testName(this) !== name) {
            throw new Error(`the harness named "${testName(this)}" for the test "${name}"`);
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
