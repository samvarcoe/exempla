import { expect } from 'chai';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import util from 'node:util';

import type { ConsoleLevel, ConsoleLike, LogLevel } from '../../../src/index.ts';
import { createLogger } from '../../../src/index.ts';
import { readEvents } from '../support/event-log.ts';
import type { ConsoleMethod } from '../support/fake-console.ts';
import { createFakeConsole } from '../support/fake-console.ts';

class DiagnosticTool {
    private readonly out: ConsoleLike;

    constructor(out: ConsoleLike) {
        this.out = out;
    }

    emitAtEveryLevel(): void {
        this.out.debug('debug from tool');
        this.out.info('info from tool');
        this.out.log('log from tool');
        this.out.warn('warn from tool');
        this.out.error('error from tool');
    }
}

describe('Logger - Mirroring', () => {
    let destination: string;

    beforeEach(() => {
        destination = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-')), 'events.jsonl');
    });

    it('Tool that accepts a ConsoleLike', () => {
        const { logger: log, control } = createLogger({ level: 'silent' });
        control.attach(destination);
        const tool = new DiagnosticTool(log);

        tool.emitAtEveryLevel();

        const written = readEvents(destination);
        expect(written.length, 'Log events held by the destination, one per call the tool made').to.equal(5);
        expect(written.map((event) => event.level), 'The level of each event, matching the method the tool called').to.deep.equal([
            'debug',
            'info',
            'info',
            'warn',
            'error',
        ]);
    });

    describe('The console level determines which entries reach the console', () => {
        it('Default console level', () => {
            const fake = createFakeConsole();
            const { logger: log } = createLogger({ console: fake.console });

            log.debug('d');
            log.info('i');
            log.warn('w');
            log.error('e');

            expect(fake.calls.map((call) => call.method), 'A logger with no console level specified should mirror only the error entry').to.deep.equal(['error']);
            expect(log.getConsoleLevel(), 'The default console level should be error').to.equal('error');
        });

        it('Console level changed mid-stream', () => {
            const fake = createFakeConsole();
            const { logger: log } = createLogger({ level: 'info', console: fake.console });

            log.setConsoleLevel('silent');
            log.info('after silencing');

            expect(fake.calls.length).to.equal(0);
            expect(log.getConsoleLevel(), 'getConsoleLevel should reflect the most recent setConsoleLevel call').to.equal('silent');
        });

        type MirrorVariation = {
            name: string;
            consoleLevel: ConsoleLevel;
            mirrored: ConsoleMethod[];
        };

        const variations: MirrorVariation[] = [
            { name: 'debug', consoleLevel: 'debug', mirrored: ['debug', 'info', 'warn', 'error'] },
            { name: 'info', consoleLevel: 'info', mirrored: ['info', 'warn', 'error'] },
            { name: 'warn', consoleLevel: 'warn', mirrored: ['warn', 'error'] },
            { name: 'error', consoleLevel: 'error', mirrored: ['error'] },
            { name: 'silent', consoleLevel: 'silent', mirrored: [] },
        ];

        describe('Console level', () => {
            variations.forEach((variation) => {
                it(variation.name, () => {
                    const fake = createFakeConsole();
                    const { logger: log } = createLogger({ level: variation.consoleLevel, console: fake.console });

                    log.debug('d');
                    log.info('i');
                    log.warn('w');
                    log.error('e');

                    expect(fake.calls.map((call) => call.method)).to.deep.equal(variation.mirrored);
                });
            });
        });
    });

    describe('Entries are mirrored through the console method for their level', () => {
        it('Log call with an object argument', () => {
            const fake = createFakeConsole();
            const { logger: log, control } = createLogger({ level: 'debug', console: fake.console });
            control.attach(destination);
            const payload = { id: 'abc', count: 3 };

            log.info(payload);

            const [event] = readEvents(destination);
            expect(fake.calls.length).to.equal(1);
            expect(fake.calls[0].args, 'The mirrored console output, the same string as the recorded message').to.deep.equal([event.message]);
        });

        it('Log call with detail', () => {
            const fake = createFakeConsole();
            const { logger: log, control } = createLogger({ level: 'debug', console: fake.console });
            control.attach(destination);

            log.info('captured', { id: 'abc', count: 3 });

            const [event] = readEvents(destination);
            expect(fake.calls.length).to.equal(1);
            expect(fake.calls[0].method, 'Console method for a call carrying detail').to.equal('info');
            expect(fake.calls[0].args, 'Console arguments for a call carrying detail').to.deep.equal([event.message, { id: 'abc', count: 3 }]);
        });

        it('Log call with an Error as detail', () => {
            const fake = createFakeConsole();
            const { logger: log, control } = createLogger({ level: 'debug', console: fake.console });
            control.attach(destination);
            const error = new Error('Registration service failed to start');

            log.error('startup failed', error);

            const [event] = readEvents(destination);
            expect(fake.calls.length).to.equal(1);
            expect(fake.calls[0].method, 'Console method for a call carrying an Error as detail').to.equal('error');
            expect(fake.calls[0].args, 'Console arguments for a call carrying an Error as detail: the message and the error as the event\'s detail records it').to.deep.equal([event.message, event.detail]);
            expect(fake.calls[0].args[1], 'The error delivered to the console: its name, message and stack trace, not the Error itself').to.deep.equal({
                name: error.name,
                message: error.message,
                stack: error.stack,
            });
        });

        const levels: LogLevel[] = ['debug', 'info', 'warn', 'error'];

        describe('Log call at each level', () => {
            levels.forEach((level) => {
                it(level, () => {
                    const fake = createFakeConsole();
                    const { logger: log } = createLogger({ level: 'debug', console: fake.console });

                    log[level]('m');

                    expect(fake.calls.length).to.equal(1);
                    expect(fake.calls[0].method).to.equal(level);
                });
            });
        });
    });

    describe('log is an alias for info', () => {
        it("Log call's recorded level", () => {
            const { logger: log, control } = createLogger({ level: 'silent' });
            control.attach(destination);

            log.log('via log');

            const [event] = readEvents(destination);
            expect(event.level, 'The level of the log event for a call via the log method').to.equal('info');
            expect(event.message, 'The message of the log event for a call via the log method').to.equal(util.format('via log'));
        });

        it("Log call's mirror destination", () => {
            const fake = createFakeConsole();
            const { logger: log } = createLogger({ level: 'info', console: fake.console });

            log.log('via log');

            expect(fake.calls.length).to.equal(1);
            expect(fake.calls[0].method).to.equal('log');
        });
    });
});
