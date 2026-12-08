import { expect } from 'chai';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import type { LoggingScope } from '../../../src/index.ts';
import { createLogger } from '../../../src/index.ts';
import { RUN_ATTRIBUTION, attributionOf, readEvents } from '../support/event-log.ts';
import { createFakeConsole } from '../support/fake-console.ts';

const SCENARIO_SCOPE: LoggingScope = {
    coordinates: {
        feature: 'User Registration',
        rule: null,
        scenario: 'New user signs up with valid details',
        example: null,
    },
    executionId: 'execution-a7f3',
    spanId: 'span-5e1d',
};

describe('Logger - Instances', () => {
    describe('Logger instances maintain independent state', () => {
        it('Logging on one instance', () => {
            const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
            const otherDestination = path.join(outputDir, 'other.jsonl');
            const { logger: target, control: targetControl } = createLogger({ level: 'silent' });
            const { control: otherControl } = createLogger({ level: 'silent' });
            targetControl.attach(path.join(outputDir, 'target.jsonl'));
            otherControl.attach(otherDestination);

            target.info('mutating call');

            expect(readEvents(otherDestination), 'Events held by the other instance\'s destination').to.deep.equal([]);
        });

        it('Console level set on one instance', () => {
            const otherFake = createFakeConsole();
            const { logger: target } = createLogger({ level: 'info' });
            const { logger: other } = createLogger({ level: 'info', console: otherFake.console });

            target.setConsoleLevel('silent');

            other.info('check');
            expect(otherFake.calls.length, 'Changing the console level on one instance should not affect the other').to.equal(1);
            expect(otherFake.calls[0].method).to.equal('info');
        });

        it('Destination attached on one instance', () => {
            const { control: targetControl } = createLogger({ level: 'silent' });
            const { control: otherControl } = createLogger({ level: 'silent' });

            targetControl.attach(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-')), 'target.jsonl'));

            expect(() => otherControl.append({ kind: 'log', level: 'info', message: 'check' }), 'Appending on an instance with no destination of its own').to.throw();
        });

        it('Logging scope opened on one instance', async () => {
            const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
            const otherDestination = path.join(outputDir, 'other.jsonl');
            const { control: targetControl } = createLogger({ level: 'silent' });
            const { control: otherControl } = createLogger({ level: 'silent' });
            targetControl.attach(path.join(outputDir, 'target.jsonl'));
            otherControl.attach(otherDestination);

            await targetControl.runInScope(SCENARIO_SCOPE, async () => {
                otherControl.append({ kind: 'log', level: 'info', message: 'check' });
            });

            const [event] = readEvents(otherDestination);
            expect(attributionOf(event), 'Attribution of an event appended on an instance with no logging scope of its own').to.deep.equal(RUN_ATTRIBUTION);
        });

        it('Factory with an initial console level', () => {
            const fake = createFakeConsole();
            const { logger: log } = createLogger({ level: 'warn', console: fake.console });

            log.debug('d');
            log.info('i');
            log.warn('w');
            log.error('e');

            expect(fake.calls.map((call) => call.method)).to.deep.equal(['warn', 'error']);
        });
    });
});
