import fs from 'node:fs';
import { AstBuilder, GherkinClassicTokenMatcher, Parser } from '@cucumber/gherkin';
import type { Background, Examples, Feature, Rule, Scenario, Step as AstStep, TableRow } from '@cucumber/messages';
import { IdGenerator } from '@cucumber/messages';
import { parse, type Node } from '@cucumber/tag-expressions';

const uuidFn = IdGenerator.uuid();
const builder = new AstBuilder(uuidFn);
const matcher = new GherkinClassicTokenMatcher();
const parser = new Parser(builder, matcher);

export type DocString = { mediaType: string | null; content: string };

export type Step = { keyword: string; text: string; docString?: DocString; dataTable?: string[][] };

export type ExampleRow = { name: string; cells: string[] };

export type ExamplesSection = {
    keyword: string;
    name: string;
    description: string;
    tags: string[];
    header: string[];
    rows: ExampleRow[];
};

export type BackgroundDefinition = {
    keyword: string;
    name: string;
    description: string;
    steps: Step[];
};

export type ScenarioDefinition = {
    keyword: string;
    name: string;
    description: string;
    tags: string[];
    steps: Step[];
    examples: ExamplesSection[];
    execute: boolean;
};

export type RuleDefinition = {
    keyword: string;
    name: string;
    description: string;
    tags: string[];
    background?: BackgroundDefinition;
    scenarios: ScenarioDefinition[];
};

export type FeatureDefinition = {
    keyword: string;
    name: string;
    description: string;
    tags: string[];
    background?: BackgroundDefinition;
    scenarios: ScenarioDefinition[];
    rules: RuleDefinition[];
};

// No guard for an absent description (''): Math.min() of nothing is Infinity, and slicing '' by it is a no-op.
const dedent = (text: string): string => {
    const lines = text.split('\n');
    const indents = lines.filter((line) => line.trim() !== '').map((line) => line.length - line.trimStart().length);
    const commonIndent = Math.min(...indents);

    return lines.map((line) => line.slice(commonIndent)).join('\n');
};

const duplicateNames = (names: string[]): string[] => {
    const duplicates = new Set(names.filter((x) => names.indexOf(x) !== names.lastIndexOf(x)));
    return Array.from(duplicates);
};

const cellValues = (row: TableRow): string[] => row.cells.map((cell) => cell.value);

// The parser keeps the separator space after a step keyword ("Given ").
const toStep = (step: AstStep): Step => ({
    keyword: step.keyword.trimEnd(),
    text: step.text,
    ...(step.docString ? { docString: { mediaType: step.docString.mediaType ?? null, content: step.docString.content } } : {}),
    ...(step.dataTable ? { dataTable: step.dataTable.rows.map(cellValues) } : {}),
});

// Only a section with no table lacks a header, and extractExamples rejects it first.
const toExamplesSection = (examples: Examples): ExamplesSection => ({
    keyword: examples.keyword,
    name: examples.name,
    description: dedent(examples.description),
    tags: examples.tags.map((tag) => tag.name),
    header: cellValues(examples.tableHeader!),
    rows: examples.tableBody.map((row) => ({ name: row.cells[0].value, cells: cellValues(row) })),
});

// Check blanks before duplicates, so an all-blank table reports the blank name.
const extractExamples = (scenario: Scenario): ExamplesSection[] => {
    if (scenario.examples.some((x) => x.tableBody.length === 0)) {
        throw new Error(`Scenario: "${scenario.name}" contains an Examples table without any rows`);
    }

    const sections = scenario.examples.map(toExamplesSection);
    const names = sections.flatMap((section) => section.rows.map((row) => row.name));

    if (names.some((x) => x.trim() === '')) {
        throw new Error(`Scenario: "${scenario.name}" contains an Examples row without a name`);
    }

    const duplicates = duplicateNames(names);

    if (duplicates.length !== 0) {
        throw new Error(
            `Scenario: "${scenario.name}" contains Examples rows with duplicate names: "${duplicates.join('", "')}"`,
        );
    }

    return sections;
};

const toScenarioDefinition = (scenario: Scenario, inheritedTags: string[], expression: Node): ScenarioDefinition => {
    const tags = scenario.tags.map((tag) => tag.name);

    return {
        keyword: scenario.keyword,
        name: scenario.name,
        description: dedent(scenario.description),
        tags,
        steps: scenario.steps.map(toStep),
        examples: extractExamples(scenario),
        execute: expression.evaluate([...inheritedTags, ...tags]),
    };
};

// The parser rejects a second Background in a scope, so the first is the only one.
const extractBackground = (children: readonly { background?: Background }[]): { background?: BackgroundDefinition } => {
    const background = children.find((x) => x.background)?.background;

    if (!background) {
        return {};
    }

    return {
        background: {
            keyword: background.keyword,
            name: background.name,
            description: dedent(background.description),
            steps: background.steps.map(toStep),
        },
    };
};

const assertUniqueScenarioNames = (scope: string, scenarios: ScenarioDefinition[]): void => {
    const duplicates = duplicateNames(scenarios.map((x) => x.name));

    if (duplicates.length !== 0) {
        throw new Error(`${scope} contains scenarios with duplicate names: "${duplicates.join('", "')}"`);
    }
};

export const getFeatureDefinition = (filePath: string, tagExpression = ''): FeatureDefinition => {
    let expression: Node;

    try {
        expression = parse(tagExpression);
    }
    catch (error) {
        throw new Error(`Failed to parse tag expression: "${tagExpression}"`, { cause: error });
    }

    if (!fs.existsSync(filePath)) {
        throw new Error('Feature file not found');
    }

    let document;

    try {
        document = parser.parse(fs.readFileSync(filePath, 'utf8'));
    }
    catch (error) {
        throw new Error('Failed to parse feature file', { cause: error });
    }

    const feature: Feature | undefined = document.feature;

    if (!feature) {
        throw new Error('No feature found in file');
    }

    const featureTags = feature.tags.map((tag) => tag.name);

    const scenarios = feature.children
        .filter((x) => x.scenario)
        .map((x) => toScenarioDefinition(x.scenario as Scenario, featureTags, expression));

    assertUniqueScenarioNames(`Feature: "${feature.name}"`, scenarios);

    const rules = feature.children.filter((x) => x.rule).map((x) => x.rule as Rule);
    const duplicateRuleNames = duplicateNames(rules.map((x) => x.name));

    if (duplicateRuleNames.length !== 0) {
        throw new Error(
            `Feature: "${feature.name}" contains rules with duplicate names: "${duplicateRuleNames.join('", "')}"`,
        );
    }

    const ruleDefinitions = rules.map((rule) => {
        const ruleTags = rule.tags.map((tag) => tag.name);
        const ruleScenarios = rule.children
            .filter((x) => x.scenario)
            .map((x) => toScenarioDefinition(x.scenario as Scenario, [...featureTags, ...ruleTags], expression));

        assertUniqueScenarioNames(`Rule: "${rule.name}"`, ruleScenarios);

        return { keyword: rule.keyword, name: rule.name, description: dedent(rule.description), tags: ruleTags, ...extractBackground(rule.children), scenarios: ruleScenarios };
    });

    return {
        keyword: feature.keyword,
        name: feature.name,
        description: dedent(feature.description),
        tags: featureTags,
        ...extractBackground(feature.children),
        scenarios,
        rules: ruleDefinitions,
    };
};
