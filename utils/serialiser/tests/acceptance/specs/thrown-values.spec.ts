import { expect } from 'chai';

import { serialiseThrown } from '../../../src/index.ts';

describe('Serialiser - Thrown Values', () => {
    describe('Thrown Errors take the error shape', () => {
        it('Thrown Error', () => {
            const cause = new TypeError('Cannot read properties of undefined');
            const error = Object.assign(new Error('Registration failed', { cause }), { code: 'E_REGISTRATION', status: 503 });

            const detail = serialiseThrown(error);

            expect(detail, 'The thrown error\'s name, message and stack trace in the thrown detail').to.deep.include({
                name: error.name,
                message: error.message,
                stack: error.stack,
            });
            expect(detail, 'The cause\'s name, message and stack trace in the thrown detail\'s cause').to.have.deep.property('cause', {
                name: cause.name,
                message: cause.message,
                stack: cause.stack,
            });
            expect(detail, 'The thrown error\'s own enumerable properties in the thrown detail').to.deep.include({ code: 'E_REGISTRATION', status: 503 });
        });
    });

    describe('Thrown values other than Errors are named by their type', () => {
        it('Non-Error value with a string message property', () => {
            const thrown = { message: 'Quota exceeded', code: 'E_QUOTA' };

            expect(serialiseThrown(thrown), 'The thrown detail of an object with a string message property: named by its type, its message property, and no stack trace').to.deep.equal({
                name: 'object',
                message: 'Quota exceeded',
            });
        });

        describe('Non-Error value without a string message property', () => {
            const variations = [
                { name: 'a string', thrown: 'timeout', type: 'string', message: 'timeout' },
                { name: 'an object with no message property', thrown: { code: 'E_QUOTA' }, type: 'object', message: '[object Object]' },
                { name: 'an object whose message property is not a string', thrown: { message: 429 }, type: 'object', message: '[object Object]' },
                { name: 'an undefined value', thrown: undefined, type: 'undefined', message: 'undefined' },
            ];

            variations.forEach(({ name, thrown, type, message }) => {
                it(name, () => {
                    expect(serialiseThrown(thrown), `The thrown detail of ${name}: named by its type, its string form, and no stack trace`).to.deep.equal({
                        name: type,
                        message,
                    });
                });
            });
        });
    });
});
