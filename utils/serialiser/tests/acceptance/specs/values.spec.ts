import { expect } from 'chai';
import util from 'node:util';

import { serialise, serialiseOrFormat } from '../../../src/index.ts';

const reasonJsonGives = (value: unknown): string => {
    try {
        JSON.stringify(value);
    }
    catch (error) {
        return (error as Error).message;
    }
    throw new Error('JSON wrote the circular structure');
};

class Point {
    x: number;
    y: number;

    constructor(x: number, y: number) {
        this.x = x;
        this.y = y;
    }
}

const forms = [
    { name: 'the strict form', serialiseIn: serialise },
    { name: 'the lenient form', serialiseIn: serialiseOrFormat },
];

describe('Serialiser - Values', () => {
    describe('Copies hold the value as JSON writes it at the moment of the call', () => {
        describe('Serialising a value', () => {
            forms.forEach(({ name, serialiseIn }) => {
                it(name, () => {
                    const value = { registration: { id: 'abc', attempts: [1, 2], confirmed: true, referrer: null } };

                    expect(serialiseIn(value), `The copy of a nested JSON object in ${name}`).to.deep.equal({
                        registration: { id: 'abc', attempts: [1, 2], confirmed: true, referrer: null },
                    });
                });
            });
        });

        describe('Value with its own JSON form', () => {
            forms.forEach(({ name, serialiseIn }) => {
                it(name, () => {
                    const value = { submittedAt: new Date('2026-04-13T10:00:00.000Z') };

                    expect(serialiseIn(value), `The copy of a value holding a Date in ${name}`).to.deep.equal({ submittedAt: '2026-04-13T10:00:00.000Z' });
                });
            });
        });

        describe('Property whose value is undefined', () => {
            forms.forEach(({ name, serialiseIn }) => {
                it(name, () => {
                    const value = { branch: undefined, commit: 'abc' };

                    expect(() => serialiseIn(value), `Serialising a value holding an undefined property in ${name}`).to.not.throw();
                    expect(serialiseIn(value), `The copy of a value holding an undefined property in ${name}: the property is omitted and the others are kept`).to.deep.equal({ commit: 'abc' });
                });
            });
        });

        describe('Value mutated after the call', () => {
            forms.forEach(({ name, serialiseIn }) => {
                it(name, () => {
                    const value = { status: 'pending', tags: ['new'] };

                    const copy = serialiseIn(value);
                    value.status = 'confirmed';
                    value.tags.push('priority');

                    expect(copy, `The copy taken in ${name}, after the value was mutated`).to.deep.equal({ status: 'pending', tags: ['new'] });
                });
            });
        });
    });

    describe('The strict form accepts only what JSON writes without loss', () => {
        it('Object with no prototype', () => {
            const value = Object.assign(Object.create(null) as Record<string, unknown>, { branch: 'main', attempts: [1, 2] });

            expect(serialise(value), 'The copy of an object with no prototype in the strict form').to.deep.equal({ branch: 'main', attempts: [1, 2] });
        });

        describe('Value holding an unsupported value', () => {
            const variations = [
                { name: 'an undefined array element', value: { service: { gateways: [undefined] } }, message: '"0" is undefined' },
                { name: 'a function', value: { service: { callback: () => 'retry' } }, message: '"callback" is a function' },
                { name: 'a symbol', value: { service: { token: Symbol('session') } }, message: '"token" is a symbol' },
                { name: 'a BigInt', value: { service: { count: 10n } }, message: '"count" is a BigInt' },
                { name: 'a non-finite number', value: { service: { ratio: Infinity } }, message: '"ratio" is a non-finite number' },
                { name: 'a built-in collection', value: { service: { sessions: new Map([['abc', 'active']]) } }, message: '"sessions" is an instance of Map' },
                { name: 'a class instance with only public fields', value: { service: { origin: new Point(1, 2) } }, message: '"origin" is an instance of Point' },
            ];

            variations.forEach(({ name, value, message }) => {
                it(name, () => {
                    expect(() => serialise(value), `Serialising a value holding ${name} in the strict form`).to.throw(message);
                });
            });
        });

        it('Circular structure in the strict form', () => {
            const value: Record<string, unknown> = { id: 'abc' };
            value.self = value;
            const reason = reasonJsonGives(value);

            expect(() => serialise(value), 'Serialising a circular structure in the strict form').to.throw(reason);
        });
    });

    describe('The lenient form never throws', () => {
        describe('Property JSON omits', () => {
            const variations = [
                { name: 'a function', omitted: () => 'retry' },
                { name: 'a symbol', omitted: Symbol('session') },
            ];

            variations.forEach(({ name, omitted }) => {
                it(name, () => {
                    const value = { id: 'abc', extra: omitted };

                    expect(() => serialiseOrFormat(value), `Serialising a value holding ${name} in the lenient form`).to.not.throw();
                    expect(serialiseOrFormat(value), `The copy of a value holding ${name}: the property is omitted and the others are kept`).to.deep.equal({ id: 'abc' });
                });
            });
        });

        it('Non-finite number in the lenient form', () => {
            const value = { id: 'abc', ratio: Infinity };

            expect(() => serialiseOrFormat(value), 'Serialising a value holding a non-finite number in the lenient form').to.not.throw();
            expect(serialiseOrFormat(value), 'The copy of a value holding a non-finite number').to.deep.equal({ id: 'abc', ratio: null });
        });

        it('Objects with no enumerable state', () => {
            const value = { sessions: new Map([['abc', 'active']]), roles: new Set(['admin']) };

            expect(serialiseOrFormat(value), 'The copy of a Map and a Set holding entries in the lenient form').to.deep.equal({ sessions: {}, roles: {} });
        });

        describe('Value JSON cannot write', () => {
            const circular: Record<string, unknown> = { id: 'abc' };
            circular.self = circular;

            const variations = [
                { name: 'a circular structure', value: circular },
                { name: 'a value holding a BigInt', value: { count: 10n } },
                { name: 'a function at the top level', value: () => 'retry' },
            ];

            variations.forEach(({ name, value }) => {
                it(name, () => {
                    expect(() => serialiseOrFormat(value), `Serialising ${name} in the lenient form`).to.not.throw();
                    expect(serialiseOrFormat(value), `The copy of ${name}: its formatted-string rendering`).to.equal(util.format(value));
                });
            });
        });
    });
});
