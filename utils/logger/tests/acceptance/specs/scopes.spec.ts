import { expect } from 'chai';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import type { LoggingScope } from '../../../src/index.ts';
import { createLogger } from '../../../src/index.ts';
import type { Attribution } from '../support/event-log.ts';
import { RUN_ATTRIBUTION, attributionOf, readEvents } from '../support/event-log.ts';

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

describe('Logger - Scopes', () => {
    let destination: string;

    beforeEach(() => {
        destination = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-')), 'events.jsonl');
    });

    describe('A log call attributes to the logging scope it runs in', () => {
        it('Outside any scope', () => {
            const { logger: log, control } = createLogger({ level: 'silent' });
            control.attach(destination);

            log.warn('orphaned fixtures found');

            const [event] = readEvents(destination);
            expect(attributionOf(event), 'Attribution of a log event for a call outside any logging scope').to.deep.equal(RUN_ATTRIBUTION);
        });

        it('Within a logging scope', () => {
            const { logger: log, control } = createLogger({ level: 'silent' });
            control.attach(destination);

            control.runInScope(SCENARIO_SCOPE, () => {
                log.info('submitting registration');
            });

            const [event] = readEvents(destination);
            expect(attributionOf(event), 'Attribution of a log event for a call inside a logging scope').to.deep.equal(SCENARIO_ATTRIBUTION);
        });

        it('Deep in the call graph', async () => {
            const { logger: log, control } = createLogger({ level: 'silent' });
            control.attach(destination);

            const helper = async (): Promise<void> => {
                await new Promise((resolve) => setImmediate(resolve));
                log.info('from the helper');
            };

            await control.runInScope(SCENARIO_SCOPE, async () => {
                await helper();
            });

            const [event] = readEvents(destination);
            expect(attributionOf(event), 'Attribution of a log event for a call by a helper beyond an asynchronous boundary').to.deep.equal(SCENARIO_ATTRIBUTION);
        });

        it('Concurrent scoped executions', async () => {
            const { logger: log, control } = createLogger({ level: 'silent' });
            control.attach(destination);

            const firstFromA = Promise.withResolvers<void>();
            const firstFromB = Promise.withResolvers<void>();
            const secondFromA = Promise.withResolvers<void>();

            const executionA = async (): Promise<void> => {
                log.info('first from A');
                firstFromA.resolve();
                await firstFromB.promise;
                log.info('second from A');
                secondFromA.resolve();
            };

            const executionB = async (): Promise<void> => {
                await firstFromA.promise;
                log.info('first from B');
                firstFromB.resolve();
                await secondFromA.promise;
                log.info('second from B');
            };

            await Promise.all([
                control.runInScope(SCENARIO_SCOPE, executionA),
                control.runInScope(OTHER_SCENARIO_SCOPE, executionB),
            ]);

            const written = readEvents(destination);
            expect(written.map((event) => [event.message, attributionOf(event)]), 'Attribution of each log event from two interleaving executions').to.deep.equal([
                ['first from A', SCENARIO_ATTRIBUTION],
                ['first from B', OTHER_SCENARIO_ATTRIBUTION],
                ['second from A', SCENARIO_ATTRIBUTION],
                ['second from B', OTHER_SCENARIO_ATTRIBUTION],
            ]);
        });

        it('After the scope closes', async () => {
            const { logger: log, control } = createLogger({ level: 'silent' });
            control.attach(destination);

            await control.runInScope(SCENARIO_SCOPE, async () => {
                log.info('within the scope');
            });

            log.info('after the scope');

            const written = readEvents(destination);
            expect(written.map((event) => [event.message, attributionOf(event)]), 'Attribution of the log events logged within the scope and after it closed').to.deep.equal([
                ['within the scope', SCENARIO_ATTRIBUTION],
                ['after the scope', RUN_ATTRIBUTION],
            ]);
        });
    });
});
