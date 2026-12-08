import { afterEach, describe, test, TestRunner } from 'vitest';
import type { RunnerTestCase, TestContext, TestFunction, TestOptions } from 'vitest';
import type { Driver, TestHandle } from '../index.ts';
import { heldFailure } from '../held-failure.ts';
import { overlayHelpers } from '../overlay-helpers.ts';

// A test's task is the same object in every hook and attempt serving it, retries and concurrent
// tests included (5.0.2).
const handles = new WeakMap<RunnerTestCase, TestHandle>();

// Vitest keeps a retried test's earlier failures, and a hook's failures beside its function's (5.0.2).
// So a read counts from what was held as the function started.
const heldAtStart = new WeakMap<RunnerTestCase, number>();

// Vitest documents a task's errors only for hooks that run after the test, so this mid-test read is undocumented (5.0.2).
const held = (task: RunnerTestCase) => task.result?.errors ?? [];

// Vitest's skip flags the task's result pending before it throws, and Vitest rules the test skipped on the
// flag whatever the function throws after. The flag is undocumented, and absent from the result's type (5.0.2).
const skipState = (task: RunnerTestCase) => task.result as (NonNullable<RunnerTestCase['result']> & { pending?: boolean }) | undefined;

// A suite callback runs while its own suite collects, so a test just registered is its last task.
const collecting = () => TestRunner.getCurrentSuite();

type VitestNativeArguments = Parameters<TestFunction>;

export type VitestNativeTest = TestFunction;

export const vitestDriver: Driver<VitestNativeArguments, TestOptions, TestContext> = {
    suite: (name, callback) => {
        describe(name, () => {
            callback({ file: collecting().file.filepath });
        });
    },

    skippedSuite: (name, callback) => {
        describe.skip(name, () => {
            callback({ file: collecting().file.filepath });
        });
    },

    // Vitest's base test hands every test its whole context, so a function asks for nothing by name.
    argumentNames: () => [],

    test: (name, { options }, fn) => {
        const handle: TestHandle = { name };

        test(name, options, (context) => {
            heldAtStart.set(context.task, held(context.task).length);
            return fn(context);
        });
        handles.set(collecting().tasks.at(-1) as RunnerTestCase, handle);
        return handle;
    },

    placeholder: (name) => {
        test.todo(name);
    },

    callWithHelpers: (fn, helpers, [context]) => fn(overlayHelpers(context, helpers) as never),

    // Vitest runs after-each hooks in order only under `sequence.hooks: 'list'`, which Exempla's Vitest
    // entry point requires.
    onTestEnded: (fn) => {
        afterEach((context) => {
            fn(context);
        });
    },

    testForHookContext: (context) => handles.get(context.task)!,

    skip: ([context]) => context.skip(),

    // Vitest holds a soft assertion's failure with its name and stack (5.0.2).
    heldFailures: ([{ task }]) => held(task).slice(heldAtStart.get(task)).map(({ name, message, stack }) => heldFailure(name!, message, stack!)),

    // The skip's note rides on the value thrown until the test ends (5.0.2).
    heldSkip: ([{ task }], thrown) => (skipState(task)?.pending === true ? { reason: (thrown as { note?: string } | null)?.note } : null),

    cancelSkip: ([{ task }]) => {
        skipState(task)!.pending = false;
    },
};
