import { fileURLToPath } from 'node:url';
import { Stryker } from '@stryker-mutator/core';
import type { LogLevel, PartialStrykerOptions } from '@stryker-mutator/api/core';
import { ROUND_REPORTER, takeRoundReport } from './round-reporter.ts';
import type { RoundReport } from './round-reporter.ts';

export interface StrykerConfiguration {
    appendPlugins?: string[];
    mochaOptions?: { config?: string; [option: string]: unknown };
    thresholds?: { high?: number; low?: number; break?: number | null };
}

export interface Round {
    variants: string[];
    tests?: string[];
    mutate?: string[];
    checkers: boolean;
}

const REPORTER_MODULE = fileURLToPath(new URL('./round-reporter.ts', import.meta.url));

// Stryker's log levels are a const enum, which an isolated module cannot reference.
const WARNINGS = 'warn' as unknown as LogLevel;

const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Mocha reads a string `grep` as a regular expression over full titles.
const grepFor = (tests: string[]): string => `^(?:${tests.map(escaped).join('|')})$`;

export const runRound = async (configFile: string, configuration: StrykerConfiguration, round: Round): Promise<RoundReport> => {
    // Every process the round spawns inherits the variant list.
    process.env.VARIANTS = round.variants.join(',');

    const options: PartialStrykerOptions = {
        configFile,
        reporters: ['progress', ROUND_REPORTER],
        appendPlugins: [...configuration.appendPlugins ?? [], REPORTER_MODULE],
        thresholds: { ...configuration.thresholds, break: null },
        logLevel: WARNINGS,
        ...round.mutate && { mutate: round.mutate },
        ...!round.checkers && { checkers: [] },
        // Stryker merges options shallowly, so the Mocha options go whole.
        ...round.tests && { mochaOptions: { ...configuration.mochaOptions, grep: grepFor(round.tests) } },
    };

    await new Stryker(options).runMutationTest();

    const handedOver = takeRoundReport();

    if (handedOver === undefined) {
        throw new Error('Stryker completed the round without handing over its report');
    }

    return handedOver;
};
