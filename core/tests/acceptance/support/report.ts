import * as fs from 'node:fs';
import { expect } from 'chai';
import type { AcceptanceReport, ExampleEntry, ExecutionEntry, FeatureEntry, LogEntry, ParameterisedScenarioEntry, PlainScenarioEntry, RuleEntry, SpanEntry } from '../../../src/index.ts';

export const featureNamed = (report: AcceptanceReport, name: string): FeatureEntry => {
    const feature = report.features.find((candidate) => candidate.name === name);

    if (!feature) {
        throw new Error(`No feature entry named "${name}" in the report`);
    }

    return feature;
};

export const ruleNamed = (feature: FeatureEntry, name: string): RuleEntry => {
    const rule = feature.rules.find((candidate) => candidate.name === name);

    if (!rule) {
        throw new Error(`No rule entry named "${name}" under feature "${feature.name}"`);
    }

    return rule;
};

export const scenarioNamed = (scope: FeatureEntry | RuleEntry, name: string): PlainScenarioEntry => {
    const scenario = scope.scenarios.find((candidate) => candidate.name === name);

    if (!scenario) {
        throw new Error(`No scenario entry named "${name}" under "${scope.name}"`);
    }

    if ('examples' in scenario) {
        throw new Error(`Scenario entry "${name}" under "${scope.name}" is parameterised`);
    }

    return scenario;
};

export const parameterisedNamed = (scope: FeatureEntry | RuleEntry, name: string): ParameterisedScenarioEntry => {
    const scenario = scope.scenarios.find((candidate) => candidate.name === name);

    if (!scenario) {
        throw new Error(`No scenario entry named "${name}" under "${scope.name}"`);
    }

    if (!('examples' in scenario)) {
        throw new Error(`Scenario entry "${name}" under "${scope.name}" is not parameterised`);
    }

    return scenario;
};

// A parameterised scenario's example entries, across its Examples sections in the feature file's order.
export const examplesOf = (scenario: ParameterisedScenarioEntry): ExampleEntry[] => scenario.examples.flatMap((section) => section.examples);

export const exampleNamed = (scenario: ParameterisedScenarioEntry, name: string): ExampleEntry => {
    const example = examplesOf(scenario).find((candidate) => candidate.name === name);

    if (!example) {
        throw new Error(`No example entry named "${name}" under scenario "${scenario.name}"`);
    }

    return example;
};

export const soleExecution = (entry: PlainScenarioEntry | ExampleEntry): ExecutionEntry => {
    expect(entry.executions, `Executions of "${entry.name}"`).to.have.length(1);

    return entry.executions[0];
};

export const leavesOf = (feature: FeatureEntry): (PlainScenarioEntry | ExampleEntry)[] =>
    [feature, ...feature.rules].flatMap((scope) => scope.scenarios.flatMap((scenario): (PlainScenarioEntry | ExampleEntry)[] => ('examples' in scenario ? examplesOf(scenario) : [scenario])));

const spanBucketsOf = (at: string, spans: SpanEntry[]): { at: string; logs: LogEntry[] }[] =>
    spans.map((span) => ({ at: `${at} / span ${span.spanId}`, logs: span.logs }));

const featureBucketsOf = (feature: FeatureEntry): { at: string; logs: LogEntry[] }[] => [
    ...spanBucketsOf(feature.name, feature.spans),
    ...feature.rules.flatMap((rule) => spanBucketsOf(`${feature.name} / ${rule.name}`, rule.spans)),
    ...leavesOf(feature).flatMap((leaf) => leaf.executions.flatMap((execution) => {
        const at = `${feature.name} / ${leaf.name} / ${execution.executionId}`;

        return [{ at, logs: execution.logs }, ...spanBucketsOf(at, execution.spans)];
    })),
];

export const logBucketsOf = (report: AcceptanceReport): { at: string; logs: LogEntry[] }[] => [
    { at: 'run', logs: report.logs },
    ...report.features.flatMap(featureBucketsOf),
];

export const bucketsHolding = (report: AcceptanceReport, message: string): string[] =>
    logBucketsOf(report).filter(({ logs }) => logs.some((entry) => entry.message === message)).map(({ at }) => at);

export const linesOf = (file: string): string[] => fs.readFileSync(file, 'utf8').split('\n').filter((line) => line !== '');

export const writeLines = (file: string, lines: string[]): string => {
    fs.writeFileSync(file, lines.map((line) => `${line}\n`).join(''));

    return file;
};
