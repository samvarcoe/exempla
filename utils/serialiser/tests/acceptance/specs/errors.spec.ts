import { expect } from 'chai';
import util from 'node:util';

import { serialise, serialiseOrFormat } from '../../../src/index.ts';

describe('Serialiser - Errors', () => {
    describe('Errors are recorded with their name, message and stack trace', () => {
        it('Error at the top level', () => {
            const error = new Error('Registration service failed to start');

            expect(serialiseOrFormat(error), 'The copy of an Error with no cause and no own enumerable properties: its name, message and stack trace, and no other property').to.deep.equal({
                name: error.name,
                message: error.message,
                stack: error.stack,
            });
        });

        it('Error nested in a value', () => {
            const error = new Error('Connection reset');

            expect(serialiseOrFormat({ request: { id: 'abc' }, attempts: [{ status: 'failed', error }] }), 'The copy of a value holding an Error below its top level').to.deep.equal({
                request: { id: 'abc' },
                attempts: [{ status: 'failed', error: { name: error.name, message: error.message, stack: error.stack } }],
            });
        });

        it('Error wrapping an Error cause', () => {
            const cause = new TypeError('Cannot read properties of undefined');
            const error = new Error('Registration failed', { cause });

            const copy = serialiseOrFormat(error);

            expect(copy, 'The error\'s name, message and stack trace in the copy').to.deep.include({
                name: error.name,
                message: error.message,
                stack: error.stack,
            });
            expect(copy, 'The cause\'s name, message and stack trace in the copy\'s cause').to.have.deep.property('cause', {
                name: cause.name,
                message: cause.message,
                stack: cause.stack,
            });
        });

        it('Error wrapping a non-Error cause', () => {
            const error = new Error('Database unreachable', { cause: { code: 'ECONNREFUSED', port: 5432 } });

            const copy = serialiseOrFormat(error);

            expect(copy, 'The error\'s name, message and stack trace in the copy').to.deep.include({
                name: error.name,
                message: error.message,
                stack: error.stack,
            });
            expect(copy, 'The non-Error cause in the copy\'s cause, as JSON writes it').to.have.deep.property('cause', { code: 'ECONNREFUSED', port: 5432 });
        });

        it('Error carrying own enumerable properties', () => {
            const error = Object.assign(new Error('Request timed out'), { code: 'E_TIMEOUT', status: 503, response: { retryAfter: 30 } });

            const copy = serialiseOrFormat(error);

            expect(copy, 'The error\'s name, message and stack trace in the copy').to.deep.include({
                name: error.name,
                message: error.message,
                stack: error.stack,
            });
            expect(copy, 'Each own enumerable property in the copy, as JSON writes it').to.deep.include({
                code: 'E_TIMEOUT',
                status: 503,
                response: { retryAfter: 30 },
            });
        });

        it('Error whose class defines toJSON', () => {
            class RedactingError extends Error {
                toJSON(): unknown {
                    return { summary: 'redacted' };
                }
            }

            const error = new RedactingError('Card declined');

            expect(serialiseOrFormat(error), 'The copy of an Error whose class defines toJSON: its name, message and stack trace, and none of the toJSON method\'s output').to.deep.equal({
                name: error.name,
                message: error.message,
                stack: error.stack,
            });
        });

        it('Error mutated after the call', () => {
            const error: Error & { code: string; added?: string } = Object.assign(new Error('before'), { code: 'E_BEFORE' });
            const stack = error.stack;

            const copy = serialiseOrFormat(error);
            error.message = 'after';
            error.code = 'E_AFTER';
            error.added = 'after';

            expect(copy, 'The copy taken before the Error was mutated').to.deep.equal({
                name: 'Error',
                message: 'before',
                stack,
                code: 'E_BEFORE',
            });
        });
    });

    describe('Only Errors are recorded in the error shape', () => {
        it('Error-like plain object', () => {
            const errorLike = { message: 'Card declined', stack: 'Error: Card declined', toJSON: () => ({ summary: 'redacted' }) };

            expect(serialiseOrFormat(errorLike), 'The copy of a plain object with a message and a stack property: the toJSON method\'s output, as for any value that defines its own JSON form').to.deep.equal({ summary: 'redacted' });
        });
    });

    describe('AggregateErrors are recorded with the errors they gather', () => {
        it('AggregateError of Errors', () => {
            const first = new Error('Email address already registered');
            const second = new TypeError('Cannot read properties of undefined');
            const error = new AggregateError([first, second], 'Registration failed');

            const copy = serialiseOrFormat(error);

            expect(copy, 'The aggregate\'s name, message and stack trace in the copy').to.deep.include({
                name: 'AggregateError',
                message: error.message,
                stack: error.stack,
            });
            expect(copy, 'Each gathered error\'s name, message and stack trace in the copy\'s errors, in order').to.have.deep.property('errors', [
                { name: first.name, message: first.message, stack: first.stack },
                { name: second.name, message: second.message, stack: second.stack },
            ]);
        });

        it('AggregateError gathering a non-Error value', () => {
            const gathered = new Error('Email address already registered');
            const error = new AggregateError([{ code: 'E_RATE_LIMIT', retryAfter: 30 }, gathered], 'Registration failed');

            expect(serialiseOrFormat(error), 'The copy\'s errors: the non-Error value as JSON writes it, then the Error\'s name, message and stack trace, each in its place').to.have.deep.property('errors', [
                { code: 'E_RATE_LIMIT', retryAfter: 30 },
                { name: gathered.name, message: gathered.message, stack: gathered.stack },
            ]);
        });
    });

    describe('Error properties that cannot be serialised degrade on their own', () => {
        describe('Error property that cannot be serialised', () => {
            type UnserialisableVariation = { name: string; error: Error; property: string; value: unknown };

            const limit = 10n;
            const ownValue = Object.assign(new Error('Quota exceeded'), { code: 'E_REQUEST', limit });

            const selfReferring: Error & { code: string; origin?: Error } = Object.assign(new Error('Request rejected'), { code: 'E_REQUEST' });
            selfReferring.origin = selfReferring;

            const circularCause: Record<string, unknown> = { attempt: 1 };
            circularCause.self = circularCause;
            const unserialisableCause = Object.assign(new Error('Request failed', { cause: circularCause }), { code: 'E_REQUEST' });

            const circularGathered: Record<string, unknown> = { attempt: 1 };
            circularGathered.self = circularGathered;
            const unserialisableErrors = Object.assign(new AggregateError([circularGathered], 'Requests failed'), { code: 'E_REQUEST' });

            const variations: UnserialisableVariation[] = [
                { name: 'an own property holding a value that cannot be serialised', error: ownValue, property: 'limit', value: limit },
                { name: 'an own property referring back to the error', error: selfReferring, property: 'origin', value: selfReferring },
                { name: 'a cause that cannot be serialised', error: unserialisableCause, property: 'cause', value: circularCause },
                { name: 'gathered errors that cannot be serialised', error: unserialisableErrors, property: 'errors', value: unserialisableErrors.errors },
            ];

            variations.forEach(({ name, error, property, value }) => {
                it(name, () => {
                    expect(() => serialiseOrFormat(error), `Serialising an Error with ${name}`).to.not.throw();

                    const copy = serialiseOrFormat(error);
                    expect(copy, 'The property that cannot be serialised, recorded as its formatted-string rendering').to.have.property(property, util.format(value));
                    expect(copy, 'The error\'s name, message and stack trace in the copy').to.deep.include({
                        name: error.name,
                        message: error.message,
                        stack: error.stack,
                    });
                    expect(copy, 'The error\'s other properties in the copy, as JSON writes them').to.have.property('code', 'E_REQUEST');
                });
            });
        });
    });

    describe('Errors take the same shape in the strict form', () => {
        it('Error in a value serialised in the strict form', () => {
            const cause = new TypeError('Cannot read properties of undefined');
            const error = Object.assign(new Error('Registration failed', { cause }), { code: 'E_REGISTRATION', status: 503 });

            const copy = serialise({ service: 'registration', failure: error });

            expect(copy, 'The error\'s name, message and stack trace in the error\'s place in the copy').to.have.deep.property('failure').that.deep.includes({
                name: error.name,
                message: error.message,
                stack: error.stack,
            });
            expect(copy, 'The cause\'s name, message and stack trace in the copied error\'s cause').to.have.deep.nested.property('failure.cause', {
                name: cause.name,
                message: cause.message,
                stack: cause.stack,
            });
            expect(copy, 'The error\'s own enumerable properties in the copied error').to.have.property('failure').that.deep.includes({ code: 'E_REGISTRATION', status: 503 });
        });

        it('Error property that cannot be serialised in the strict form', () => {
            const limit = 10n;
            const error = Object.assign(new Error('Quota exceeded'), { limit });

            expect(() => serialise({ failure: error }), 'Serialising a value holding an Error with an own property that cannot be serialised, in the strict form').to.not.throw();

            const copy = serialise({ failure: error });
            expect(copy, 'The property that cannot be serialised, recorded as its formatted-string rendering').to.have.nested.property('failure.limit', util.format(limit));
            expect(copy, 'The error\'s name, message and stack trace in the copied error').to.have.property('failure').that.deep.includes({
                name: error.name,
                message: error.message,
                stack: error.stack,
            });
        });

        it('AggregateError in a value serialised in the strict form', () => {
            const first = new Error('Email address already registered');
            const second = new TypeError('Cannot read properties of undefined');
            const error = new AggregateError([first, second], 'Registration failed');

            const copy = serialise({ service: 'registration', failure: error });

            expect(copy, 'The aggregate\'s name, message and stack trace in the aggregate\'s place in the copy').to.have.deep.property('failure').that.deep.includes({
                name: 'AggregateError',
                message: error.message,
                stack: error.stack,
            });
            expect(copy, 'Each gathered error\'s name, message and stack trace in the copied aggregate\'s errors, in order').to.have.deep.nested.property('failure.errors', [
                { name: first.name, message: first.message, stack: first.stack },
                { name: second.name, message: second.message, stack: second.stack },
            ]);
        });
    });
});
