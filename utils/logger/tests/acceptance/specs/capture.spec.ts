import { expect } from 'chai';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import util from 'node:util';
import sinon from 'sinon';

import { createLogger } from '../../../src/index.ts';
import { readEvents } from '../support/event-log.ts';
import { createFakeConsole } from '../support/fake-console.ts';

const CLOCK_START = new Date('2026-04-13T10:00:00.000Z').getTime();

describe('Logger - Capture', () => {
    let destination: string;

    beforeEach(() => {
        destination = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-')), 'events.jsonl');
    });

    it('Logging an entry', () => {
        const clock = sinon.useFakeTimers({ toFake: ['Date'], now: CLOCK_START });

        try {
            const { logger: log, control } = createLogger({ level: 'silent' });
            control.attach(destination);

            log.info('submitting registration');

            const written = readEvents(destination);
            expect(written, 'Events held by the destination when the call returns').to.have.lengthOf(1);

            const [event] = written;
            expect(event.kind, 'The kind of the written event').to.equal('log');
            expect(event.level, 'The level the event records').to.equal('info');
            expect(event.message, 'The formatted message the event records').to.equal(util.format('submitting registration'));
            expect(event.timestamp, 'The instant of the call the event records').to.equal(CLOCK_START);
            expect(event, 'An event for a call carrying no detail').to.not.have.property('detail');
        }
        finally {
            clock.restore();
        }
    });

    it('Log call below the console level', () => {
        const fake = createFakeConsole();
        const { logger: log, control } = createLogger({ level: 'info', console: fake.console });
        control.attach(destination);

        log.debug('quiet diagnostic');

        const written = readEvents(destination);
        expect(written.map((event) => [event.level, event.message]), 'Events held by the destination for a call below the console level').to.deep.equal([['debug', util.format('quiet diagnostic')]]);
        expect(fake.calls, 'Console calls for a call below the console level').to.deep.equal([]);
    });

    it('Silent console level', () => {
        const fake = createFakeConsole();
        const { logger: log, control } = createLogger({ level: 'silent', console: fake.console });
        control.attach(destination);

        log.debug('d');
        log.info('i');
        log.warn('w');
        log.error('e');

        expect(readEvents(destination).map((event) => event.level), 'Events held by the destination under a silent console level').to.deep.equal(['debug', 'info', 'warn', 'error']);
        expect(fake.calls, 'Console calls under a silent console level').to.deep.equal([]);
    });

    it('Log call with structured detail', () => {
        const { logger: log, control } = createLogger({ level: 'silent' });
        control.attach(destination);

        log.info('user created', { id: 'abc', roles: ['admin'] });

        const [event] = readEvents(destination);
        expect(event.message, 'The message of an event for a call carrying structured detail').to.equal(util.format('user created'));
        expect(event.detail, 'The detail snapshot of an event for a call carrying structured detail').to.deep.equal({ id: 'abc', roles: ['admin'] });
    });

    it('Logged object mutated after the call', () => {
        const { logger: log, control } = createLogger({ level: 'silent' });
        control.attach(destination);
        const subject = { value: 'before' };
        const expectedMessage = util.format({ value: 'before' });

        log.info(subject);
        subject.value = 'after';

        const [event] = readEvents(destination);
        expect(event.message, 'The message of the event after the logged object was mutated').to.equal(expectedMessage);
    });

    it('Detail mutated after the call', () => {
        const { logger: log, control } = createLogger({ level: 'silent' });
        control.attach(destination);
        const subject = { value: 'before' };

        log.info('snapshot', subject);
        subject.value = 'after';

        const [event] = readEvents(destination);
        expect(event.detail, 'The detail of the event after the logged object was mutated').to.deep.equal({ value: 'before' });
    });

    it('Detail that cannot be serialised', () => {
        const { logger: log, control } = createLogger({ level: 'silent' });
        control.attach(destination);
        const subject: Record<string, unknown> = { id: 'abc' };
        subject.self = subject;

        expect(() => log.info('circular detail', subject), 'Logging detail that cannot be serialised').to.not.throw();

        const [event] = readEvents(destination);
        expect(event.detail, 'The detail of the event for a value that cannot be serialised').to.equal(util.format(subject));
    });

    it('Log call with an Error as detail', () => {
        const { logger: log, control } = createLogger({ level: 'silent' });
        control.attach(destination);
        const cause = new TypeError('Cannot read properties of undefined');
        const error = Object.assign(new Error('Registration failed', { cause }), { code: 'E_REGISTRATION', status: 503 });

        log.error('registration failed', error);

        const [event] = readEvents(destination);
        expect(event.detail, 'The error\'s name, message and stack trace in the event\'s detail').to.deep.include({
            name: error.name,
            message: error.message,
            stack: error.stack,
        });
        expect(event.detail, 'The cause\'s name, message and stack trace in the detail\'s cause').to.have.deep.property('cause', {
            name: cause.name,
            message: cause.message,
            stack: cause.stack,
        });
        expect(event.detail, 'The error\'s own enumerable properties in the event\'s detail').to.deep.include({ code: 'E_REGISTRATION', status: 503 });
    });

    describe('A level method never requires a destination', () => {
        it('Log call with no destination attached', () => {
            const fake = createFakeConsole();
            const { logger: log, control } = createLogger({ level: 'info', console: fake.console });

            expect(() => log.info('submitting registration'), 'A level-method call with no destination attached').to.not.throw();
            expect(fake.calls, 'Console calls for a level-method call with no destination attached').to.deep.equal([
                { method: 'info', args: [util.format('submitting registration')] },
            ]);

            control.attach(destination);
            expect(readEvents(destination), 'Events held by a destination attached after the call').to.deep.equal([]);
        });
    });
});
