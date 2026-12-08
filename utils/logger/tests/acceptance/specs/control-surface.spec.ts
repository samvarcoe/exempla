import { expect } from 'chai';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { threadId } from 'node:worker_threads';
import sinon from 'sinon';

import type { LoggingScope } from '../../../src/index.ts';
import { createLogger } from '../../../src/index.ts';
import type { Attribution } from '../support/event-log.ts';
import { RUN_ATTRIBUTION, attributionOf, readEvents } from '../support/event-log.ts';
import { createFakeConsole } from '../support/fake-console.ts';

const CLOCK_START = new Date('2026-04-13T10:00:00.000Z').getTime();

// Written out, not derived from the scopes: flattening the coordinates onto the envelope is under test.
const SCENARIO_SCOPE: LoggingScope = {
    coordinates: {
        feature: 'User Registration',
        rule: 'Invalid inputs are rejected before any resources are created',
        scenario: 'User submits an invalid email format',
        example: 'whitespace only',
    },
    executionId: 'execution-a7f3',
    spanId: 'span-5e1d',
};

const SCENARIO_ATTRIBUTION: Attribution = {
    feature: 'User Registration',
    rule: 'Invalid inputs are rejected before any resources are created',
    scenario: 'User submits an invalid email format',
    example: 'whitespace only',
    executionId: 'execution-a7f3',
    spanId: 'span-5e1d',
};

const OTHER_SCENARIO_SCOPE: LoggingScope = {
    coordinates: {
        feature: 'User Registration',
        rule: null,
        scenario: 'New user signs up with valid details',
        example: null,
    },
    executionId: 'execution-b2c9',
    spanId: 'span-9c40',
};

const OTHER_SCENARIO_ATTRIBUTION: Attribution = {
    feature: 'User Registration',
    rule: null,
    scenario: 'New user signs up with valid details',
    example: null,
    executionId: 'execution-b2c9',
    spanId: 'span-9c40',
};

const FEATURE_SCOPE: LoggingScope = {
    coordinates: {
        feature: 'User Registration',
        rule: null,
        scenario: null,
        example: null,
    },
    executionId: 'execution-0001',
    spanId: 'span-0001',
};

describe('Logger - Control Surface', () => {
    let destination: string;

    beforeEach(() => {
        destination = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-')), 'events.jsonl');
    });

    describe('Every appended event is written whole at the moment of the call', () => {
        it('Appending an event', () => {
            const clock = sinon.useFakeTimers({ toFake: ['Date'], now: CLOCK_START });

            try {
                const { control } = createLogger({ level: 'silent' });
                control.attach(destination);

                control.append({ kind: 'log', level: 'info', message: 'submitting registration' });

                const contents = fs.readFileSync(destination, 'utf8');
                expect(contents.endsWith('\n'), 'The destination when the append call returns').to.equal(true);
                expect(contents.split('\n').filter((line) => line !== ''), 'Lines held by the destination after one append').to.have.lengthOf(1);

                const [event] = readEvents(destination);
                expect(event.kind, 'The written event\'s kind').to.equal('log');
                expect(event.message, 'The written event\'s message').to.equal('submitting registration');
                expect(event.pid, 'The process the event was emitted from').to.equal(process.pid);
                expect(event.threadId, 'The thread the event was emitted from').to.equal(threadId);
                expect(event.timestamp, 'The time the event was emitted').to.equal(CLOCK_START);
            }
            finally {
                clock.restore();
            }
        });

        it('Events appended in sequence', () => {
            const { control } = createLogger({ level: 'silent' });
            control.attach(destination);

            control.append({ kind: 'log', level: 'info', message: 'first' });
            control.append({ kind: 'log', level: 'warn', message: 'second' });
            control.append({ kind: 'log', level: 'error', message: 'third' });

            const written = readEvents(destination);
            expect(written.map((event) => event.message), 'Events held by the destination after three appends').to.deep.equal(['first', 'second', 'third']);
        });
    });

    describe('The envelope attributes every event to the logging scope it was written in', () => {
        it('Within a logging scope', () => {
            const { control } = createLogger({ level: 'silent' });
            control.attach(destination);

            control.runInScope(SCENARIO_SCOPE, () => {
                control.append({ kind: 'log', level: 'info', message: 'submitting registration' });
            });

            const [event] = readEvents(destination);
            expect(attributionOf(event), 'Attribution of an event appended inside a logging scope').to.deep.equal(SCENARIO_ATTRIBUTION);
        });

        it('Deep in the call graph', async () => {
            const { control } = createLogger({ level: 'silent' });
            control.attach(destination);

            const helper = async (): Promise<void> => {
                await new Promise((resolve) => setImmediate(resolve));
                control.append({ kind: 'log', level: 'info', message: 'from the helper' });
            };

            await control.runInScope(SCENARIO_SCOPE, async () => {
                await helper();
            });

            const [event] = readEvents(destination);
            expect(attributionOf(event), 'Attribution of an event appended by a helper beyond an asynchronous boundary').to.deep.equal(SCENARIO_ATTRIBUTION);
        });

        it('Nested scopes', () => {
            const { control } = createLogger({ level: 'silent' });
            control.attach(destination);

            control.runInScope(FEATURE_SCOPE, () => {
                control.runInScope(SCENARIO_SCOPE, () => {
                    control.append({ kind: 'log', level: 'info', message: 'from the inner scope' });
                });
            });

            const [event] = readEvents(destination);
            expect(attributionOf(event), 'Attribution of an event appended inside a nested scope').to.deep.equal(SCENARIO_ATTRIBUTION);
        });

        it('Concurrent scoped executions', async () => {
            const { control } = createLogger({ level: 'silent' });
            control.attach(destination);

            const firstFromA = Promise.withResolvers<void>();
            const firstFromB = Promise.withResolvers<void>();
            const secondFromA = Promise.withResolvers<void>();

            const executionA = async (): Promise<void> => {
                control.append({ kind: 'log', level: 'info', message: 'first from A' });
                firstFromA.resolve();
                await firstFromB.promise;
                control.append({ kind: 'log', level: 'info', message: 'second from A' });
                secondFromA.resolve();
            };

            const executionB = async (): Promise<void> => {
                await firstFromA.promise;
                control.append({ kind: 'log', level: 'info', message: 'first from B' });
                firstFromB.resolve();
                await secondFromA.promise;
                control.append({ kind: 'log', level: 'info', message: 'second from B' });
            };

            await Promise.all([
                control.runInScope(SCENARIO_SCOPE, executionA),
                control.runInScope(OTHER_SCENARIO_SCOPE, executionB),
            ]);

            const written = readEvents(destination);
            expect(written.map((event) => [event.message, attributionOf(event)]), 'Attribution of each event appended by two interleaving executions').to.deep.equal([
                ['first from A', SCENARIO_ATTRIBUTION],
                ['first from B', OTHER_SCENARIO_ATTRIBUTION],
                ['second from A', SCENARIO_ATTRIBUTION],
                ['second from B', OTHER_SCENARIO_ATTRIBUTION],
            ]);
        });

        it('Outside any scope', () => {
            const { control } = createLogger({ level: 'silent' });
            control.attach(destination);

            control.append({ kind: 'log', level: 'warn', message: 'orphaned fixtures found' });

            const [event] = readEvents(destination);
            expect(attributionOf(event), 'Attribution of an event appended outside any logging scope').to.deep.equal(RUN_ATTRIBUTION);
        });

        it('Payload carrying an attribution field', () => {
            const { control } = createLogger({ level: 'silent' });
            control.attach(destination);

            control.runInScope(SCENARIO_SCOPE, () => {
                control.append({ kind: 'log', level: 'info', message: 'submitting registration', feature: 'A feature the payload supplied' });
            });

            const [event] = readEvents(destination);
            expect(event.feature, 'The feature field of an event whose payload carried its own').to.equal('User Registration');
        });
    });

    describe('Only log events are mirrored to the console', () => {
        it('A kind other than log', () => {
            const fake = createFakeConsole();
            // Every level is admitted, so silence can only come from the kind.
            const { control } = createLogger({ level: 'debug', console: fake.console });
            control.attach(destination);

            control.append({ kind: 'scenario-started', name: 'User submits an invalid email format', tags: ['@smoke'] });

            const [event] = readEvents(destination);
            expect(event.kind, 'The written event\'s kind').to.equal('scenario-started');
            expect(event.name, 'A payload field of the written event').to.equal('User submits an invalid email format');
            expect(event.tags, 'A payload field of the written event').to.deep.equal(['@smoke']);
            expect(fake.calls, 'Console calls for an event of a kind other than log').to.deep.equal([]);
        });

        it('A log event at or above the console level', () => {
            const fake = createFakeConsole();
            const { control } = createLogger({ level: 'warn', console: fake.console });
            control.attach(destination);

            control.append({ kind: 'log', level: 'warn', message: 'orphaned fixtures found', detail: { count: 3 } });

            expect(fake.calls, 'Console calls for a log event at the console level').to.deep.equal([
                { method: 'warn', args: ['orphaned fixtures found', { count: 3 }] },
            ]);
        });

        it('A log event below the console level', () => {
            const fake = createFakeConsole();
            const { control } = createLogger({ level: 'error', console: fake.console });
            control.attach(destination);

            control.append({ kind: 'log', level: 'info', message: 'submitting registration' });

            const written = readEvents(destination);
            expect(written.map((event) => event.message), 'Events held by the destination for a log event below the console level').to.deep.equal(['submitting registration']);
            expect(fake.calls, 'Console calls for a log event below the console level').to.deep.equal([]);
        });
    });

    describe('Appending with no destination attached is an error', () => {
        it('No destination attached', () => {
            const { control } = createLogger({ level: 'silent' });

            // The error must name the destination, so an incidental failure deeper down cannot pass for it.
            expect(() => control.append({ kind: 'log', level: 'error', message: 'submitting registration' }), 'Appending with no destination attached').to.throw(/destination/i);

            control.attach(destination);
            expect(readEvents(destination), 'Events held by a destination attached after a failed append').to.deep.equal([]);
        });
    });
});
