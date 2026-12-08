import type { ConsoleLike } from '../../../src/index.ts';

export type ConsoleMethod = keyof ConsoleLike;

export type ConsoleCall = { method: ConsoleMethod; args: unknown[] };

export type FakeConsole = { console: ConsoleLike; calls: ConsoleCall[] };

export const createFakeConsole = (): FakeConsole => {
    const calls: ConsoleCall[] = [];
    const console: ConsoleLike = {
        debug: (...args: unknown[]): void => { calls.push({ method: 'debug', args }); },
        info: (...args: unknown[]): void => { calls.push({ method: 'info', args }); },
        log: (...args: unknown[]): void => { calls.push({ method: 'log', args }); },
        warn: (...args: unknown[]): void => { calls.push({ method: 'warn', args }); },
        error: (...args: unknown[]): void => { calls.push({ method: 'error', args }); },
    };
    return { console, calls };
};
