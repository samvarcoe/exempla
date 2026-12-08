import type { TestInfo } from '@playwright/test';
import type { TestContext } from 'vitest';

// The WebdriverIO testrunner runs Mocha, so its fixtures reach Mocha's context.
const framework = (): string => process.env.VARIANT_RUNNER === 'wdio' ? 'mocha' : process.env.VARIANT_RUNNER!;

export const testContext = (receiver: unknown, handed: ArrayLike<unknown>): unknown => ({
    mocha: receiver,
    playwright: handed[1],
}[framework()] ?? handed[0]);

// The native arguments as the driver takes them, which on Mocha are the context it binds to `this`.
export const nativeArguments = (receiver: unknown, handed: ArrayLike<unknown>): unknown[] => framework() === 'mocha' ? [receiver] : Array.from(handed);

// Which execution of its test this is, from one. Playwright runs a retry in a fresh worker, so a count kept in the
// test file starts again (1.63.0).
export const attemptOf = (receiver: unknown, handed: ArrayLike<unknown>): number => 1 + {
    // Mocha's one reader of the retry index, which its types mark protected (11.7.6).
    mocha: () => (receiver as { test: { currentRetry(): number } }).test.currentRetry(),
    vitest: () => (handed[0] as TestContext).task.result!.retryCount!,
    playwright: () => (handed[1] as TestInfo).retry,
}[framework()]!();
