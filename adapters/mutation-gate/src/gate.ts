import * as fs from 'node:fs';
import * as path from 'node:path';
import type { schema } from '@stryker-mutator/api/core';
import { counted, layOut, numeral, roundLine } from './lines.ts';
import type { RoundSummary } from './lines.ts';
import { runnerVariantOf, listTests } from './listing.ts';
import { mergedResultOf, isDetected, isUndetected, killersIn, rangesOf, mergeRound, remainingIn, reportOf, scoreOf, undetectedIn, writeReport } from './report.ts';
import { runRound } from './round.ts';
import type { StrykerConfiguration, Round } from './round.ts';
import type { RoundReport } from './round-reporter.ts';
import { changeOf, readTestList, testListText } from './test-list.ts';
import type { TestList } from './test-list.ts';

const [configFile] = process.argv.slice(2);
const configuration = JSON.parse(fs.readFileSync(configFile, 'utf8')) as StrykerConfiguration;
const testListFile = path.join(path.dirname(configFile), 'mutation-tests.txt');

const tests = listTests(configuration.mochaOptions?.config);
// The interface registers variants in the variant matrix's order, so first appearance is that order.
const matrix = [...new Set(tests.map(runnerVariantOf).filter((variant) => variant !== undefined))];
const testsOn = (variant: string): string[] => tests.filter((test) => runnerVariantOf(test) === variant);
const runnerVariantsOf = (titles: string[]): string[] => matrix.filter((variant) => titles.some((title) => runnerVariantOf(title) === variant));

const earlier = readTestList(testListFile);

const firstRound = (list: TestList | undefined): Round & { describe: (mutants: number) => string; cold: boolean } => {
    const known = list !== undefined && tests.some((test) => list.tests.has(test));
    const killers = known ? tests.filter((test) => list.killers.has(test)) : [];
    const added = known ? tests.filter((test) => !list.tests.has(test)) : [];

    if (killers.length + added.length === 0) {
        return {
            variants: [matrix[0]],
            checkers: true,
            cold: true,
            describe: (mutants) => `${matrix[0]}: ${counted(testsOn(matrix[0]).length, 'test')}, ${counted(mutants, 'mutant')}`,
        };
    }

    const parts = [
        ...killers.length === 0 ? [] : [`${counted(killers.length, 'killer')} on ${counted(runnerVariantsOf(killers).length, 'runner variant')}`],
        ...added.length === 0 ? [] : [`${counted(added.length, 'new test')} on ${counted(runnerVariantsOf(added).length, 'runner variant')}`],
    ];

    return {
        variants: runnerVariantsOf([...killers, ...added]),
        tests: [...killers, ...added],
        checkers: true,
        cold: false,
        describe: (mutants) => `test list: ${parts.join(', ')}, ${counted(mutants, 'mutant')}`,
    };
};

const tryRound = async (number: number, round: Round): Promise<RoundReport | undefined> => {
    try {
        return await runRound(configFile, configuration, round);
    }
    catch (error) {
        console.log(`round ${number} (${round.variants.join(', ')}) failed: ${error instanceof Error ? error.message : String(error)}`);

        return undefined;
    }
};

const gate = async (): Promise<number> => {
    const first = firstRound(earlier?.list);
    const firstReport = await tryRound(1, first);

    if (firstReport === undefined) {
        return 1;
    }

    const merged = mergedResultOf(firstReport.report);
    const tested = [...merged.mutants.values()].map(({ mutant }) => mutant).filter((mutant) => mutant.status !== 'Ignored');
    const firstSummary = {
        number: 1,
        description: first.describe(tested.length),
        compileErrors: tested.filter((mutant) => mutant.status === 'CompileError').length,
        detected: tested.filter(isDetected).length,
        remaining: tested.filter(isUndetected).length,
    };
    const later = matrix.slice(first.cold ? 1 : 0);
    const layout = layOut(
        firstSummary,
        firstSummary.remaining === 0 ? [] : later.map((variant) => `${variant}: ${counted(testsOn(variant).length, 'test')}, ${counted(firstSummary.remaining, 'mutant')}`),
        later.length + 1,
        tested.length,
    );

    console.log(roundLine(layout, firstSummary));

    for (const [index, variant] of later.entries()) {
        const remaining = remainingIn(merged);

        if (remaining.length === 0) {
            break;
        }

        const round = await tryRound(index + 2, { variants: [variant], mutate: rangesOf(remaining), checkers: false });

        if (round === undefined) {
            return 1;
        }

        const { detected } = mergeRound(merged, round.report);
        const summary: RoundSummary = {
            number: index + 2,
            description: `${variant}: ${counted(testsOn(variant).length, 'test')}, ${counted(remaining.length, 'mutant')}`,
            detected,
            remaining: remainingIn(merged).length,
        };

        console.log(roundLine(layout, summary));
    }

    const { options } = firstReport;
    const thresholds: schema.Thresholds = { high: options.thresholds.high, low: options.thresholds.low };
    const report = reportOf(merged, thresholds);
    const { mutationScore, totalDetected, totalValid } = scoreOf(report);

    console.log(`mutation score ${mutationScore.toFixed(2)}% (${numeral(totalDetected)} of ${numeral(totalValid)} detected)`);

    for (const line of undetectedIn(report)) {
        console.log(line);
    }

    const list: TestList = { tests: new Set(tests), killers: killersIn(merged) };
    const text = testListText(list);

    if (text === earlier?.text) {
        console.log('test list unchanged');
    }
    else {
        fs.writeFileSync(testListFile, text);
        console.log(`test list changed: ${changeOf(earlier?.list, list)}`);
    }

    writeReport(report, { html: options.htmlReporter.fileName, json: options.jsonReporter.fileName });
    console.log(`report: ${options.htmlReporter.fileName}`);

    const breaking = configuration.thresholds?.break ?? null;

    return breaking !== null && mutationScore < breaking ? 1 : 0;
};

process.exitCode = await gate();
