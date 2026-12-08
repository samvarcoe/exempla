import type { TestInfo } from '@playwright/test';
import type { TestContext } from 'vitest';

type Hook = () => unknown;
type TestHook = (context: unknown) => unknown;

interface Framework {
    beforeAll(fn: Hook): void;
    afterAll(fn: Hook): void;
    beforeEach(fn: TestHook): void;
    afterEach(fn: TestHook): void;
    testName(context: unknown): string;
    nativeOption: unknown;
}

// Each hook resolves to nothing: Vitest runs a function a hook returns as its teardown.

// The WebdriverIO testrunner runs Mocha, whose hooks are globals.
const mocha = (): Framework => ({
    beforeAll: (fn) => {
        before(async () => {
            await fn();
        });
    },
    afterAll: (fn) => {
        after(async () => {
            await fn();
        });
    },
    beforeEach: (fn) => {
        globalThis.beforeEach(async function (this: Mocha.Context) {
            await fn(this);
        });
    },
    afterEach: (fn) => {
        globalThis.afterEach(async function (this: Mocha.Context) {
            await fn(this);
        });
    },
    // In a test function, Mocha's context names the test itself as `test`.
    testName: (context) => (context as Mocha.Context).test!.title,
    // Mocha takes no native options.
    nativeOption: undefined,
});

const vitest = async (): Promise<Framework> => {
    const framework = await import('vitest');

    return {
        beforeAll: (fn) => {
            framework.beforeAll(async () => {
                await fn();
            });
        },
        afterAll: (fn) => {
            framework.afterAll(async () => {
                await fn();
            });
        },
        beforeEach: (fn) => {
            framework.beforeEach(async (context) => {
                await fn(context);
            });
        },
        afterEach: (fn) => {
            framework.afterEach(async (context) => {
                await fn(context);
            });
        },
        testName: (context) => (context as TestContext).task.name,
        nativeOption: { retry: 1 },
    };
};

// Playwright refuses a first parameter that is not a destructuring, hence the empty patterns.
/* eslint-disable no-empty-pattern */
const playwright = async (): Promise<Framework> => {
    const { test } = await import('@playwright/test');

    return {
        beforeAll: (fn) => {
            test.beforeAll(async () => {
                await fn();
            });
        },
        afterAll: (fn) => {
            test.afterAll(async () => {
                await fn();
            });
        },
        beforeEach: (fn) => {
            test.beforeEach(async ({}, testInfo) => {
                await fn(testInfo);
            });
        },
        afterEach: (fn) => {
            test.afterEach(async ({}, testInfo) => {
                await fn(testInfo);
            });
        },
        testName: (context) => (context as TestInfo).title,
        nativeOption: { annotation: { type: 'skip' } },
    };
};
/* eslint-enable no-empty-pattern */

// The launch names the runner, so a process imports its own framework's package and no other.
const RUNNER = process.env.VARIANT_RUNNER;
const framework = RUNNER === 'vitest' ? await vitest() : RUNNER === 'playwright' ? await playwright() : mocha();

export const { beforeAll, afterAll, beforeEach, afterEach, testName, nativeOption } = framework;
