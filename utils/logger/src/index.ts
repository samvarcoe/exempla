import { AsyncLocalStorage } from 'node:async_hooks';
import fs from 'node:fs';
import util from 'node:util';
import { threadId } from 'node:worker_threads';

import { serialiseOrFormat } from '../../serialiser/src/index.ts';

/** Severity of a log event, lowest to highest: `debug`, `info`, `warn`, `error`. */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
/**
 * The console level: a {@link LogLevel}, or `'silent'` to mirror nothing.
 * Log events at or above the level print to the console.
 */
export type ConsoleLevel = LogLevel | 'silent';

/**
 * The console-style write methods every logger exposes. Each call puts a log
 * event on the execution record, attributed to the span, execution or run it
 * was made in. The event also prints to the console when its level meets the
 * console level (see {@link Logger.setConsoleLevel}).
 *
 * `message` is formatted on its own, and `detail` is recorded beside it as a
 * serialised snapshot. Printf-style calls that fold several arguments into one
 * string are not supported. The second argument is structured data, not
 * substitution values.
 */
export interface ConsoleLike {
    /** Records a `debug`-level event. */
    debug(message?: unknown, detail?: unknown): void;
    /** Records an `info`-level event. */
    info(message?: unknown, detail?: unknown): void;
    /** Records an `info`-level event; alias of {@link ConsoleLike.info}. */
    log(message?: unknown, detail?: unknown): void;
    /** Records a `warn`-level event. */
    warn(message?: unknown, detail?: unknown): void;
    /** Records an `error`-level event. */
    error(message?: unknown, detail?: unknown): void;
}

/**
 * A logger that puts log events on the execution record and mirrors them to the
 * console by level. Exempla exposes a shared singleton as {@link logger}.
 */
export interface Logger extends ConsoleLike {
    /** Returns the current console level. */
    getConsoleLevel(): ConsoleLevel;
    /**
     * Sets the console level. Log events at or above it print; the rest are
     * recorded silently, and `'silent'` turns mirroring off entirely.
     * Defaults to `'error'`. The record is unaffected by the console level:
     * the execution record always carries every event.
     */
    setConsoleLevel(level: ConsoleLevel): void;
}

/**
 * The feature, rule, scenario and example an event belongs to, by name, with
 * `null` for any that does not apply. All four `null` means the run as a whole.
 */
export type Coordinates = {
    feature: string | null;
    rule: string | null;
    scenario: string | null;
    example: string | null;
};

export type LoggingScope = {
    coordinates: Coordinates;
    executionId: string | null;
    spanId: string | null;
};

export interface LoggerControl {
    attach(path: string): void;
    runInScope<T>(context: LoggingScope, fn: () => T): T;
    append(event: { kind: string } & Record<string, unknown>): void;
}

type Envelope = Coordinates & {
    executionId: string | null;
    spanId: string | null;
    pid: number;
    threadId: number;
    timestamp: number;
};

export type CreateLoggerOptions = {
    level?: ConsoleLevel;
    console?: ConsoleLike;
};

// `silent` ranks above `error` so mirror() needs one comparison: a separate `silent` guard would
// mutate to `if (false)` and survive mutation testing.
const RANK: Record<ConsoleLevel, number> = {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3,
    silent: 4,
};

type ConsoleMethod = keyof ConsoleLike;

export const createLogger = (options: CreateLoggerOptions = {}): { logger: Logger; control: LoggerControl } => {
    let consoleLevel: ConsoleLevel = options.level ?? 'error';
    const consoleSink: ConsoleLike = options.console ?? globalThis.console;

    const scopes = new AsyncLocalStorage<LoggingScope>();
    let destinationFd: number | null = null;

    const stamp = (): Envelope => {
        const loggingScope = scopes.getStore();

        return {
            feature: loggingScope?.coordinates.feature ?? null,
            rule: loggingScope?.coordinates.rule ?? null,
            scenario: loggingScope?.coordinates.scenario ?? null,
            example: loggingScope?.coordinates.example ?? null,
            executionId: loggingScope?.executionId ?? null,
            spanId: loggingScope?.spanId ?? null,
            pid: process.pid,
            threadId,
            timestamp: Date.now(),
        };
    };

    // One writeSync per event: appendFileSync's retry loop can tear a line under concurrent writers.
    // The stamp spreads last so no payload field can displace it.
    const write = (fd: number, event: { kind: string } & Record<string, unknown>): void => {
        fs.writeSync(fd, `${JSON.stringify({ ...event, ...stamp() })}\n`);
    };

    // Pass no second argument when there is no detail: an explicit `undefined` would print.
    const mirror = (level: LogLevel, method: ConsoleMethod, message: string, detail: unknown): void => {
        if (RANK[level] < RANK[consoleLevel]) return;

        if (detail === undefined) {
            consoleSink[method](message);
            return;
        }

        consoleSink[method](message, detail);
    };

    // No throw without a destination: a consumer with no execution record configured is not a wiring defect.
    const emit = (level: LogLevel, method: ConsoleMethod, message: unknown, detail: unknown): void => {
        const event: { kind: 'log'; level: LogLevel; message: string; detail?: unknown } = { kind: 'log', level, message: util.format(message) };

        // Absent, not undefined, so an event reads the same compared structurally or by key.
        if (detail !== undefined) {
            event.detail = serialiseOrFormat(detail);
        }

        if (destinationFd !== null) {
            write(destinationFd, event);
        }

        mirror(level, method, event.message, event.detail);
    };

    const logger: Logger = {
        debug: (message?: unknown, detail?: unknown): void => emit('debug', 'debug', message, detail),
        info: (message?: unknown, detail?: unknown): void => emit('info', 'info', message, detail),
        log: (message?: unknown, detail?: unknown): void => emit('info', 'log', message, detail),
        warn: (message?: unknown, detail?: unknown): void => emit('warn', 'warn', message, detail),
        error: (message?: unknown, detail?: unknown): void => emit('error', 'error', message, detail),

        getConsoleLevel: (): ConsoleLevel => consoleLevel,

        setConsoleLevel: (next: ConsoleLevel): void => {
            consoleLevel = next;
        },
    };

    const control: LoggerControl = {
        attach: (path: string): void => {
            destinationFd = fs.openSync(path, 'a');
        },

        // Always run(), never enterWith(): enterWith leaks the context beyond the execution it was opened for.
        runInScope: <T>(context: LoggingScope, fn: () => T): T => scopes.run(Object.freeze(context), fn),

        append: (event: { kind: string } & Record<string, unknown>): void => {
            // Keep the explicit guard: writeSync on a null descriptor throws a TypeError that names no defect.
            if (destinationFd === null) {
                throw new Error('Logger has no destination attached: attach one before appending events');
            }

            write(destinationFd, event);

            // The console method is the level's own name: the `log` alias belongs to the level methods only.
            if (event.kind === 'log') {
                const level = event.level as LogLevel;
                mirror(level, level, event.message as string, event.detail);
            }
        },
    };

    return { logger, control };
};

const shared = createLogger();

/**
 * The shared logger. Import it into a test to put diagnostics on the
 * execution record, attributed to the execution that wrote them:
 *
 * @example
 * import { logger } from 'exempla';
 *
 * logger.info('Submitting registration for a new email address');
 *
 * Error-level events mirror to the console by default; raise or lower that
 * with {@link Logger.setConsoleLevel} in a setup file.
 */
export const logger: Logger = shared.logger;

// Package-internal: never export it from the package root.
export const loggerControl: LoggerControl = shared.control;
