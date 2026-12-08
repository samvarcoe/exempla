import type { Driver, TestHandle } from '../index.ts';

// Registers through Mocha's globals, not the `mocha` package's exports. Under a runner that bundles
// its own Mocha copy, the imported copy's delegation context is never assigned.

// Keyed by the test's function, which a retry's clone shares. Read off the test Mocha created: the
// WebdriverIO testrunner wraps Mocha's `it` and hands Mocha a function of its own.
const handles = new WeakMap<Mocha.Func | Mocha.AsyncFunc, TestHandle>();

// Mocha binds its context to `this`; the driver hands it as the first native argument.
type MochaNativeArguments = [context: ThisParameterType<Mocha.AsyncFunc>];

// A native test function Mocha awaits, rather than one taking a done callback.
export type MochaNativeTest = Mocha.AsyncFunc;

export const mochaDriver: Driver<MochaNativeArguments, never, Mocha.Context> = {
    // Mocha sets the loading file on the suite before it calls the suite callback.
    suite: (name, callback) => {
        describe(name, function (this: Mocha.Suite) {
            callback({ file: this.file! });
        });
    },

    skippedSuite: (name, callback) => {
        describe.skip(name, function (this: Mocha.Suite) {
            callback({ file: this.file! });
        });
    },

    // Mocha hands every test its context and nothing else, so a function asks for nothing by name.
    argumentNames: () => [],

    // A plain function, so Mocha hands its context as `this`. Of arity zero, so Mocha awaits its
    // promise rather than a done callback. Mocha takes no native options.
    test: (name, _registration, fn) => {
        const handle: TestHandle = { name };

        const registered = function (this: Mocha.Context) {
            return fn(this);
        };
        handles.set(it(name, registered).fn!, handle);
        return handle;
    },

    placeholder: (name) => {
        it(name);
    },

    // Mocha hands a native test its context as `this` and no parameter, so the helpers stand alone in the first.
    callWithHelpers: (fn, helpers, [context]) => fn.call(context, helpers as never),

    // Mocha runs a suite's after-each hooks in registration order, once it has ruled on the test.
    onTestEnded: (fn) => {
        afterEach(function (this: Mocha.Context) {
            fn(this);
        });
    },

    testForHookContext: (context) => handles.get(context.currentTest!.fn!)!,

    skip: ([context]) => context.skip(),

    // Mocha's ecosystem offers no soft assertions, so a Mocha test fails only by throwing.
    heldFailures: () => [],

    // Mocha's skip flags the test pending before it throws, and Mocha rules the test skipped on the flag
    // whatever the function throws after (11.7.6). The skip takes no reason.
    heldSkip: ([context]) => (context.test!.pending ? { reason: undefined } : null),

    cancelSkip: ([context]) => {
        context.test!.pending = false;
    },
};
