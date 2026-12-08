import { stripVTControlCharacters } from 'node:util';
import { expect } from 'expect-webdriverio';
import { heldFailure } from '../held-failure.ts';
import { mochaDriver } from '../mocha/driver.ts';

// The testrunner keeps a retried test's earlier failures under the same test (9.33.1). So a read counts
// from what was held as the function started. Mocha clones a test to retry it, so each attempt is its own key.
const heldAtStart = new WeakMap<Mocha.Runnable, number>();

// The testrunner holds a soft assertion's failure for the test it is running, in a store every copy of
// `expect-webdriverio` of one major version shares. It colours message and stack where the terminal
// shows colour (6.1.0).
const held = () => expect.getSoftFailures().map(({ error }) => heldFailure(error.name, stripVTControlCharacters(error.message), stripVTControlCharacters(error.stack!)));

// Registers through Mocha's driver, which the testrunner runs in every worker. Only the read of held
// failures is the testrunner's.
export const wdioDriver: typeof mochaDriver = {
    ...mochaDriver,

    test: (name, registration, fn) => mochaDriver.test(name, registration, (context) => {
        heldAtStart.set(context.test!, expect.getSoftFailures().length);
        return fn(context);
    }),

    heldFailures: ([context]) => held().slice(heldAtStart.get(context.test!)),
};
