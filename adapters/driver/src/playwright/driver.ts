import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripVTControlCharacters } from 'node:util';
import { test } from '@playwright/test';
import type { TestInfo, TestInfoError } from '@playwright/test';
import type { Driver, TestHandle } from '../index.ts';
import { heldFailure } from '../held-failure.ts';
import { overlayHelpers } from '../overlay-helpers.ts';

type Registration = Parameters<typeof test>;

export type PlaywrightNativeTest = Registration[2];
export type PlaywrightNativeArguments = Parameters<PlaywrightNativeTest>;
export type PlaywrightNativeOptions = Registration[1];

// Playwright hands every hook and attempt serving a test its registered function as
// `testInfo.fn` (1.63.0).
// eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
const handles = new WeakMap<Function, TestHandle>();

// A test's info holds a before-each hook's failures beside its function's, so a read counts from what
// was held as the function started.
const heldAtStart = new WeakMap<TestInfo, number>();

// Playwright does not export its record of the loading file, but it runs a suite callback while the
// file loads. So the file is the outermost frame outside Node's internals and node_modules. An ES
// module's frame names it by URL (1.63.0).
const loadingFile = (): string => {
    const { stackTraceLimit, prepareStackTrace } = Error;
    const holder: { stack?: NodeJS.CallSite[] } = {};
    let frames: NodeJS.CallSite[];

    // Frames are formatted when the stack is first read, so read it before restoring the formatter.
    try {
        Error.stackTraceLimit = Infinity;
        Error.prepareStackTrace = (_error, callSites) => callSites;
        Error.captureStackTrace(holder);
        frames = holder.stack!;
    }
    finally {
        Error.stackTraceLimit = stackTraceLimit;
        Error.prepareStackTrace = prepareStackTrace;
    }

    const files = frames
        // A built-in's frame names no file, which reads as no absolute path.
        .map((frame) => String(frame.getFileName()))
        .map((file) => file.startsWith('file:') ? fileURLToPath(file) : file)
        .filter((file) => path.isAbsolute(file) && !file.split(path.sep).includes('node_modules'));

    return files.at(-1)!;
};

const topLevelParts = (text: string): string[] => {
    const parts: string[] = [];
    let depth = 0;
    let start = 0;

    [...text].forEach((character, index) => {
        if ('{['.includes(character)) {
            depth += 1;
        }
        else if ('}]'.includes(character)) {
            depth -= 1;
        }
        else if (character === ',' && depth === 0) {
            parts.push(text.slice(start, index));
            start = index + 1;
        }
    });
    parts.push(text.slice(start));

    return parts.map((part) => part.trim()).filter((part) => part !== '');
};

// Playwright's rule (1.63.0), simplified. It prepares the fixtures that a test function's first
// parameter destructures, reading the source up to the first `)`. It refuses any other form at load.
// A form read wrongly here still meets Playwright's refusal, on the signature `test` registers.
const fixtureNames = (fn: (...parameters: never[]) => unknown, own: string[]): string[] => {
    const source = fn.toString();
    const [first] = topLevelParts(source.slice(source.indexOf('(') + 1, source.indexOf(')')));

    if (first === undefined) {
        return [];
    }

    if (!first.startsWith('{')) {
        throw new Error(`First argument must use the object destructuring pattern: ${first}`);
    }

    return topLevelParts(first.slice(1, -1))
        .map((property) => property.split(':')[0])
        .filter((name) => !own.includes(name));
};

// Playwright holds a soft assertion's failure with its name only as its message's prefix. It colours
// both message and stack for the terminal (1.63.0).
const asHeldFailure = ({ message, stack }: TestInfoError): Error => {
    const plain = stripVTControlCharacters(message!);
    const separator = plain.indexOf(': ');

    return heldFailure(plain.slice(0, separator), plain.slice(separator + 2), stripVTControlCharacters(stack!));
};

// Playwright refuses a first parameter that is not a destructuring, hence the empty patterns.
/* eslint-disable no-empty-pattern */
export const playwrightDriver: Driver<PlaywrightNativeArguments, PlaywrightNativeOptions, TestInfo> = {
    suite: (name, callback) => {
        test.describe(name, () => {
            callback({ file: loadingFile() });
        });
    },

    skippedSuite: (name, callback) => {
        test.describe.skip(name, () => {
            callback({ file: loadingFile() });
        });
    },

    argumentNames: fixtureNames,

    // Playwright prepares only the fixtures a function's source names, so the registered function's
    // source names those the test asks for. It refuses `undefined` details (1.63.0).
    test: (name, { options, argumentNames = [] }, fn) => {
        const handle: TestHandle = { name };

        const registered = (...native: PlaywrightNativeArguments) => {
            const [, testInfo] = native;

            heldAtStart.set(testInfo, testInfo.errors.length);
            return fn(...native);
        };
        registered.toString = () => `({ ${argumentNames.join(', ')} }, testInfo) => undefined`;

        if (options === undefined) {
            test(name, registered);
        }
        else {
            test(name, options, registered);
        }

        handles.set(registered, handle);
        return handle;
    },

    // Without a function, `fixme` would skip the enclosing suite instead.
    placeholder: (name) => {
        test.fixme(name, () => undefined);
    },

    callWithHelpers: (fn, helpers, [fixtures, testInfo]) => fn(overlayHelpers(fixtures, helpers) as never, testInfo as never),

    // Playwright runs a suite's after-each hooks in registration order, after ruling on the test.
    onTestEnded: (fn) => {
        test.afterEach(({}, testInfo) => {
            fn(testInfo);
        });
    },

    testForHookContext: (context) => handles.get(context.fn)!,

    // Typed void, but throws Playwright's skip signal.
    skip: ([, testInfo]) => testInfo.skip() as never,

    heldFailures: ([, testInfo]) => testInfo.errors.slice(heldAtStart.get(testInfo)).map(asHeldFailure),

    // Playwright's skip and fixme push an annotation carrying their description, then set the expected status
    // and throw (1.63.0).
    heldSkip: ([, testInfo]) => (testInfo.expectedStatus === 'skipped' ? { reason: testInfo.annotations.at(-1)!.description } : null),

    // Playwright fails a test on any throw but its skip's own, whatever the expected status (1.63.0).
    cancelSkip: () => undefined,
};
/* eslint-enable no-empty-pattern */
