import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as path from 'node:path';
import { calculateMutationTestMetrics } from 'mutation-testing-metrics';
import type { schema } from '@stryker-mutator/api/core';

type Mutant = schema.MutantResult;

const DETECTED: schema.MutantStatus[] = ['Killed', 'Timeout'];
const UNDETECTED: schema.MutantStatus[] = ['Survived', 'NoCoverage'];

export const isDetected = (mutant: Mutant): boolean => DETECTED.includes(mutant.status);
export const isUndetected = (mutant: Mutant): boolean => UNDETECTED.includes(mutant.status);

export interface MergedResult {
    first: schema.MutationTestResult;
    mutants: Map<string, { file: string; mutant: Mutant }>;
    testFiles: Map<string, { source?: string; titles: Set<string> }>;
}

const keyOf = (file: string, { location: { start, end }, mutatorName, replacement }: Mutant): string =>
    JSON.stringify([file, start.line, start.column, end.line, end.column, mutatorName, replacement]);

// Each round numbers its tests from zero, so the merged result names tests by full title until reportOf
// numbers them again.
const mutantsTestedIn = (report: schema.MutationTestResult, merged: Pick<MergedResult, 'testFiles'>): { key: string; file: string; mutant: Mutant }[] => {
    const titles = new Map<string, string>();

    for (const [file, { source, tests }] of Object.entries(report.testFiles ?? {})) {
        const filed = merged.testFiles.get(file) ?? { source, titles: new Set() };

        for (const test of tests) {
            titles.set(test.id, test.name);
            filed.titles.add(test.name);
        }

        merged.testFiles.set(file, filed);
    }

    const named = (ids: string[] | undefined): string[] | undefined => ids?.map((id) => titles.get(id) ?? id);

    return Object.entries(report.files).flatMap(([file, { mutants }]) => mutants.map((mutant) => ({
        key: keyOf(file, mutant),
        file,
        mutant: { ...mutant, killedBy: named(mutant.killedBy), coveredBy: named(mutant.coveredBy) },
    })));
};

export const mergedResultOf = (report: schema.MutationTestResult): MergedResult => {
    const merged: MergedResult = { first: report, mutants: new Map(), testFiles: new Map() };

    for (const { key, file, mutant } of mutantsTestedIn(report, merged)) {
        merged.mutants.set(key, { file, mutant });
    }

    return merged;
};

const retested = (earlier: Mutant, later: Mutant): Mutant => ({
    ...earlier,
    status: later.status,
    statusReason: later.statusReason,
    killedBy: later.killedBy,
    coveredBy: [...new Set([...earlier.coveredBy ?? [], ...later.coveredBy ?? []])],
    testsCompleted: (earlier.testsCompleted ?? 0) + (later.testsCompleted ?? 0),
});

// A re-run span can hold mutants already detected; only undetected ones take the later status.
export const mergeRound = (merged: MergedResult, report: schema.MutationTestResult): { detected: number } => {
    let detected = 0;

    for (const { key, mutant } of mutantsTestedIn(report, merged)) {
        const entry = merged.mutants.get(key);

        if (entry !== undefined && isUndetected(entry.mutant)) {
            entry.mutant = retested(entry.mutant, mutant);
            detected += isDetected(mutant) ? 1 : 0;
        }
    }

    return { detected };
};

export const remainingIn = (merged: MergedResult): { file: string; mutant: Mutant }[] =>
    [...merged.mutants.values()].filter(({ mutant }) => isUndetected(mutant));

// A `mutate` range counts lines from 1 and columns from 0; the report counts both from 1.
export const rangesOf = (remaining: { file: string; mutant: Mutant }[]): string[] => [...new Set(remaining.map(({ file, mutant: { location: { start, end } } }) =>
    `${file}:${start.line}:${start.column - 1}-${end.line}:${end.column - 1}`))];

export const killersIn = (merged: MergedResult): Set<string> =>
    new Set([...merged.mutants.values()].flatMap(({ mutant }) => mutant.killedBy ?? []));

export const reportOf = (merged: MergedResult, thresholds: schema.Thresholds): schema.MutationTestResult => {
    const ids = new Map([...merged.testFiles.values()].flatMap(({ titles }) => [...titles]).map((title, index) => [title, index.toString()]));
    const numbered = (titles: string[] | undefined): string[] | undefined => titles?.map((title) => ids.get(title) ?? title);

    const files = Object.fromEntries(Object.entries(merged.first.files).map(([file, result]) => [file, {
        ...result,
        mutants: result.mutants.map((mutant) => {
            const { mutant: entry } = merged.mutants.get(keyOf(file, mutant)) ?? { mutant };

            return { ...entry, killedBy: numbered(entry.killedBy), coveredBy: numbered(entry.coveredBy) };
        }),
    }]));

    const testFiles = Object.fromEntries([...merged.testFiles].map(([file, { source, titles }]) => [file, {
        source,
        tests: [...titles].map((title) => ({ id: ids.get(title) ?? title, name: title })),
    }]));

    return { ...merged.first, thresholds, files, testFiles };
};

export const scoreOf = (report: schema.MutationTestResult): { mutationScore: number; totalDetected: number; totalValid: number } =>
    calculateMutationTestMetrics(report).systemUnderTestMetrics.metrics;

export const undetectedIn = (report: schema.MutationTestResult): string[] => Object.entries(report.files)
    .flatMap(([file, { mutants }]) => mutants.map((mutant) => ({ file, mutant })))
    .filter(({ mutant }) => isUndetected(mutant))
    .sort((one, other) => (one.file < other.file ? -1 : one.file > other.file ? 1 : 0)
      || one.mutant.location.start.line - other.mutant.location.start.line
      || one.mutant.location.start.column - other.mutant.location.start.column)
    .map(({ file, mutant }) => `undetected: ${file}:${mutant.location.start.line}:${mutant.location.start.column} ${mutant.mutatorName}`);

// The report as Stryker's HTML and JSON reporters render it.
const ELEMENTS = createRequire(import.meta.url).resolve('mutation-testing-elements/dist/mutation-test-elements.js');

const htmlOf = (report: schema.MutationTestResult): string => `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <script>
    ${fs.readFileSync(ELEMENTS, 'utf8')}
  </script>
</head>
<body>
  <mutation-test-report-app titlePostfix="Stryker"></mutation-test-report-app>
  <script>
    const app = document.querySelector('mutation-test-report-app');
    app.report = ${JSON.stringify(report).replace(/</g, '<"+"')};
    const updateTheme = () => {
      document.body.style.backgroundColor = app.themeBackgroundColor;
    };
    app.addEventListener('theme-changed', updateTheme);
    updateTheme();
  </script>
</body>
</html>
`;

const write = (file: string, content: string): void => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
};

export const writeReport = (report: schema.MutationTestResult, files: { html: string; json: string }): void => {
    write(files.json, JSON.stringify(report, null, 2));
    write(files.html, htmlOf(report));
};
