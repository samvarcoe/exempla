import type { BackgroundDefinition, FeatureDefinition, RuleDefinition, ScenarioDefinition } from '../../utils/gherkin/src/index.ts';
import { getFeatureDefinition } from '../../utils/gherkin/src/index.ts';

import { filesDeclared, pathBelowRoot } from './declarations.ts';
import type { Background, SnapshotFeature, SnapshotRule, SnapshotScenario } from './events.ts';
import { DEFAULT_TAG_EXPRESSION } from './run.ts';

const toSnapshotBackground = (background: BackgroundDefinition | undefined): { background?: Background } =>
    background ? { background } : {};

const toSnapshotScenario = ({ keyword, name, tags, description, steps, examples }: ScenarioDefinition): SnapshotScenario => ({
    keyword,
    name,
    tags,
    description,
    steps,
    ...(examples.length !== 0 ? { examples } : {}),
});

const selectedScenarios = (scenarios: ScenarioDefinition[]): SnapshotScenario[] =>
    scenarios.filter((scenario) => scenario.execute).map(toSnapshotScenario);

const toSnapshotRules = (rules: RuleDefinition[]): SnapshotRule[] =>
    rules
        .map(({ keyword, name, tags, description, background, scenarios }) => ({
            keyword,
            name,
            tags,
            description,
            ...toSnapshotBackground(background),
            scenarios: selectedScenarios(scenarios),
        }))
        .filter((rule) => rule.scenarios.length !== 0);

const toSnapshotFeature = (mirroredPath: string, hasTestFile: boolean, { keyword, name, tags, description, background, scenarios, rules }: FeatureDefinition): SnapshotFeature | undefined => {
    const snapshotScenarios = selectedScenarios(scenarios);
    const snapshotRules = toSnapshotRules(rules);

    if (snapshotScenarios.length === 0 && snapshotRules.length === 0) {
        return undefined;
    }

    return {
        keyword,
        name,
        mirroredPath,
        hasTestFile,
        tags,
        description,
        ...toSnapshotBackground(background),
        scenarios: snapshotScenarios,
        rules: snapshotRules,
    };
};

export const readRequirementsSet = (declaration: string, configurationFile: string, tagExpression: string, testPaths: ReadonlySet<string>): SnapshotFeature[] => {
    const files = filesDeclared(declaration);

    if (files.length === 0) {
        throw new Error(`Configuration option "specification.requirements" matches no feature file: "${declaration}" [${configurationFile}]`);
    }

    const declaringFiles = new Map<string, string[]>();
    const snapshot: SnapshotFeature[] = [];

    for (const file of files) {
        let definition: FeatureDefinition;

        try {
            definition = getFeatureDefinition(file, tagExpression);
        }
        catch (error) {
            throw new Error(`Feature file "${file}" could not be parsed`, { cause: error });
        }

        declaringFiles.set(definition.name, [...(declaringFiles.get(definition.name) ?? []), file]);

        const mirroredPath = pathBelowRoot(file, declaration);
        const feature = toSnapshotFeature(mirroredPath, testPaths.has(mirroredPath), definition);

        if (feature) {
            snapshot.push(feature);
        }
    }

    for (const [name, paths] of declaringFiles) {
        if (paths.length > 1) {
            throw new Error(`Feature "${name}" is declared in more than one file: "${paths.join('", "')}"`);
        }
    }

    if (snapshot.length === 0 && tagExpression === DEFAULT_TAG_EXPRESSION) {
        throw new Error(`Configuration option "specification.requirements" matches no scenario: "${declaration}" [${configurationFile}]`);
    }

    if (snapshot.length === 0) {
        throw new Error(`Configuration option "tagExpression" admits no scenario: "${tagExpression}" [${configurationFile}]`);
    }

    return snapshot;
};
