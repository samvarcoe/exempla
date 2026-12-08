import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { expect } from 'chai';

import { getFeatureDefinition } from '../../utils/gherkin/src/index.ts';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

type RegisteredTest = { title: string; ancestors: string[] };

type StructureBySpecPath = Map<string, RegisteredTest[]>;

type MirrorModule = {
    specsDirectory: string;
    requirementsDirectory: string;
};

const run = (command: string, args: string[]): string => {
    try {
        return execFileSync(command, args, {
            cwd: repoRoot,
            encoding: 'utf8',
            stdio: 'pipe',
            maxBuffer: 64 * 1024 * 1024,
        });
    }
    catch (error) {
        const e = error as { stdout?: string; stderr?: string };

        // A spec that fails to load exits the dry run non-zero but still reports.
        if (!e.stdout) {
            throw new Error(`\`${command} ${args.join(' ')}\` produced no report:\n${e.stderr ?? ''}`);
        }

        return e.stdout;
    }
};

const collect = (specsDirectory: string): StructureBySpecPath => {
    const stdout = run('npx', ['mocha', '--ui', 'bdd', '--dry-run', '--reporter', './tests/binding/structure-reporter.cjs', `${specsDirectory}/**/*.spec.ts`]);

    const tests = JSON.parse(stdout) as { file: string; path: string[] }[];
    const structure: StructureBySpecPath = new Map();

    for (const test of tests) {
        const specFile = path.relative(path.join(repoRoot, specsDirectory), test.file);
        const registered = structure.get(specFile) ?? [];
        registered.push({ title: test.path[test.path.length - 1], ancestors: test.path.slice(0, -1) });
        structure.set(specFile, registered);
    }

    return structure;
};

const modules: MirrorModule[] = [
    { specsDirectory: 'core/tests/acceptance/specs', requirementsDirectory: 'core/requirements' },
    { specsDirectory: 'utils/gherkin/tests/acceptance/specs', requirementsDirectory: 'utils/gherkin/requirements' },
    { specsDirectory: 'utils/logger/tests/acceptance/specs', requirementsDirectory: 'utils/logger/requirements' },
    { specsDirectory: 'utils/serialiser/tests/acceptance/specs', requirementsDirectory: 'utils/serialiser/requirements' },
    { specsDirectory: 'adapters/driver/tests/acceptance/specs', requirementsDirectory: 'adapters/driver/requirements' },
    { specsDirectory: 'adapters/harness/tests/acceptance/specs', requirementsDirectory: 'adapters/harness/requirements' },
    { specsDirectory: 'adapters/runner-variants/tests/acceptance/specs', requirementsDirectory: 'adapters/runner-variants/requirements' },
    { specsDirectory: 'adapters/mutation-gate/tests/acceptance/specs', requirementsDirectory: 'adapters/mutation-gate/requirements' },
    { specsDirectory: 'adapters/reporter/tests/acceptance/specs', requirementsDirectory: 'adapters/reporter/requirements' },
    { specsDirectory: 'tools/html-report/tests/acceptance/specs', requirementsDirectory: 'tools/html-report/requirements' },
];

const specFilesOf = (module: MirrorModule): string[] =>
    fs.readdirSync(path.join(repoRoot, module.specsDirectory), { recursive: true, encoding: 'utf8' })
        .filter((file) => file.endsWith('.spec.ts'))
        .sort();

const featureFileFor = (module: MirrorModule, specFile: string): string =>
    path.join(module.requirementsDirectory, specFile.replace(/\.spec\.ts$/, '.feature'));

const testPositions = (featureFile: string): RegisteredTest[] => {
    const definition = getFeatureDefinition(featureFile);
    const root = [definition.name];

    const scenarioPositions = (scenarios: typeof definition.scenarios, ancestors: string[]) => {
        const ordered = [...scenarios.filter((scenario) => !scenario.examples.length), ...scenarios.filter((scenario) => scenario.examples.length)];

        return ordered.flatMap((scenario) => scenario.examples.length
            ? scenario.examples.flatMap((section) => section.rows.map((row) => ({ title: row.name, ancestors: [...ancestors, scenario.name] })))
            : [{ title: scenario.name, ancestors }]);
    };

    return [
        ...scenarioPositions(definition.scenarios, root),
        ...definition.rules.flatMap((rule) => scenarioPositions(rule.scenarios, [...root, rule.name])),
    ];
};

const describePosition = (test: RegisteredTest) => test.ancestors.length
    ? `"${test.title}" under "${test.ancestors.join(' > ')}"`
    : `"${test.title}" at the top level`;

const bindingViolations = (positions: RegisteredTest[], tests: RegisteredTest[]): string[] => {
    const positionIndex = new Map(positions.map((position, index) => [JSON.stringify([...position.ancestors, position.title]), index]));

    const violations: string[] = [];
    const seen = new Set<string>();
    let previous: { test: RegisteredTest; index: number } | undefined;

    for (const test of tests) {
        const key = JSON.stringify([...test.ancestors, test.title]);
        const index = positionIndex.get(key);

        if (index === undefined) {
            const elsewhere = positions.find((position) => position.title === test.title);
            const hint = elsewhere ? `; the feature file places ${describePosition(elsewhere)}` : '';
            violations.push(`${describePosition(test)} has no matching position in the feature file${hint}`);
            continue;
        }

        if (seen.has(key)) {
            violations.push(`${describePosition(test)} is implemented more than once`);
            continue;
        }

        seen.add(key);

        if (previous && index < previous.index) {
            violations.push(`${describePosition(test)} is declared after "${previous.test.title}" but the feature file orders it first`);
        }

        previous = { test, index };
    }

    return violations;
};

// Lazy, so a run filtered with --fgrep pays only for its own module's dry run.
const collected = new Map<string, StructureBySpecPath>();

const structureOf = (module: MirrorModule): StructureBySpecPath => {
    if (!collected.has(module.specsDirectory)) {
        collected.set(module.specsDirectory, collect(module.specsDirectory));
    }

    return collected.get(module.specsDirectory)!;
};

describe('Binding Check', () => {
    for (const module of modules) {
        for (const specFile of specFilesOf(module)) {
            it(`${module.specsDirectory}/${specFile} is bound to ${featureFileFor(module, specFile)}`, () => {
                const featureFile = path.join(repoRoot, featureFileFor(module, specFile));

                expect(fs.existsSync(featureFile), `${specFile} implements no requirements file — expected ${featureFileFor(module, specFile)}`).to.equal(true);

                const tests = structureOf(module).get(specFile);
                expect(tests, `${specFile} was not loaded by the dry run`).to.not.equal(undefined);

                const violations = bindingViolations(testPositions(featureFile), tests!);

                expect(violations, `Tests in ${specFile} that are not bound to the feature file`).to.deep.equal([]);
            });
        }
    }
});
