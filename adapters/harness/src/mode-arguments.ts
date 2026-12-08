import type { Runner } from './contract.ts';
import { runnerVariantIn } from './runner-variant.ts';
import { MODE as mocha } from './mocha/harness.ts';
import { MODE as playwright } from './playwright/harness.ts';
import { MODE as vitest } from './vitest/harness.ts';
import { MODE as wdio } from './wdio/harness.ts';

const MODES: Record<Runner, Record<string, string[]>> = { mocha, vitest, playwright, wdio };

export const modeArguments = (env: Record<string, string | undefined>): string[] => {
    const { runner, mode } = runnerVariantIn(env);

    return MODES[runner][mode];
};
