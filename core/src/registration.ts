import { randomUUID } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';

import type { FeatureDefinition, RuleDefinition, ScenarioDefinition } from '../../utils/gherkin/src/index.ts';
import { getFeatureDefinition } from '../../utils/gherkin/src/index.ts';
import type { Coordinates, LoggingScope } from '../../utils/logger/src/index.ts';
import { loggerControl } from '../../utils/logger/src/index.ts';
import { serialiseThrown } from '../../utils/serialiser/src/index.ts';

import { getConfiguration } from './run.ts';

import { fileAt, isDeclared, pathBelowRoot } from './declarations.ts';

import { getDriver } from '../../adapters/driver/src/process-driver.ts';
import type { Driver, TestHandle } from '../../adapters/driver/src/index.ts';

import type { ScenarioCoordinates } from './events.ts';

import type { ExecutionState } from './execution.ts';
import { runScenarioTest, spanIn } from './execution.ts';

import { emit, emitAt, toPosix } from './stream.ts';

import type { Binding, FeatureHelpers, NativeOptions, ParameterisedScenarioBinding, ParameterisedScenarioOptions, RuleHelpers, ScenarioBinding, ScenarioTestFunction, SpanFunction } from './types.ts';

const appendSourcePath = (error: unknown, sourcePath: string): unknown => {
    if (error instanceof Error) {
        error.message = `${error.message} [${sourcePath}]`;
    }

    return error;
};

const testFileOf = (file: string): string => toPosix(path.relative(process.cwd(), file));

const filesBound = new Set<string>();

// Vitest runs a file's suite callbacks only once the whole file has loaded (5.0.2).
let callsMade = 0;

// A runner may still run what a file registered before its binding failed, as the WebdriverIO testrunner does (9.33.1).
const filesFailingBinding = new Set<string>();

// Exempla's helpers join the first native argument under these names, beside a binding's own such as an example's row.
// So no test function asks the framework for one.
const HELPER_NAMES = ['given', 'span'];

type RegistrationScope = { feature: string; rule: string | null };

type MatchedBinding = { binding: Binding; definition: ScenarioDefinition };

const exampleNamesOf = (definition: ScenarioDefinition): string[] =>
    definition.examples.flatMap((section) => section.rows.map((row) => row.name));

const validateBindingsAgainstDefinitions = (featureName: string, definitions: ScenarioDefinition[], bindings: Binding[]): void => {
    const bindingNames = [...new Set(bindings.map((x) => x.name))];
    const scenarioNames = definitions.map((x) => x.name);
    const testsWithoutRequirements = bindingNames.filter((x) => !scenarioNames.includes(x));

    if (testsWithoutRequirements.length !== 0) {
        throw new Error(
            `Feature: "${featureName}" contains tests with no matching scenario in the feature file: "${testsWithoutRequirements.join('", "')}"`,
        );
    }
};

const duplicateNames = (names: string[]): string[] => {
    return Array.from(new Set(names.filter((x) => names.indexOf(x) !== names.lastIndexOf(x))));
};

const validateBindingsHaveUniqueNames = (bindings: Binding[]): void => {
    const duplicates = duplicateNames(bindings.map((x) => x.name));

    if (duplicates.length !== 0) {
        throw new Error(`Tests with duplicate names: "${duplicates.join('", "')}"`);
    }
};

// Runs after requirement matching, so every binding has a definition.
const validateExamplesAgainstRows = (definitions: ScenarioDefinition[], bindings: Binding[]): void => {
    for (const binding of bindings) {
        const exampleNames = exampleNamesOf(definitions.find((x) => x.name === binding.name)!);

        if (!('examples' in binding) && exampleNames.length !== 0) {
            throw new Error(`Scenario "${binding.name}" has Examples rows and must be implemented with scenario.each()`);
        }

        if ('examples' in binding) {
            if (exampleNames.length === 0) {
                throw new Error(`Parameterised scenario "${binding.name}" has no Examples rows in the feature file`);
            }

            const unmatchedExamples = binding.examples.map((x) => x.name).filter((x) => !exampleNames.includes(x));

            if (unmatchedExamples.length !== 0) {
                throw new Error(
                    `Parameterised scenario "${binding.name}" has examples with no matching row in the Examples table: "${unmatchedExamples.join('", "')}"`,
                );
            }
        }
    }
};

const matchBindings = (featureName: string, definitions: ScenarioDefinition[], bindings: Binding[]): MatchedBinding[] => {
    validateBindingsAgainstDefinitions(featureName, definitions, bindings);
    validateBindingsHaveUniqueNames(bindings);
    validateExamplesAgainstRows(definitions, bindings);

    return bindings.map((binding) => ({
        binding,
        definition: definitions.find((x) => x.name === binding.name)!,
    }));
};

const createScenarioFunction = (bindings: Binding[], refuseMisplaced: (name: string) => void) => {
    function scenario(name: string, ...rest: [ScenarioTestFunction] | [NativeOptions, ScenarioTestFunction]): void {
        refuseMisplaced(name);
        const [options, testFunction] = rest.length === 2 ? rest : [undefined, rest[0]];

        bindings.push({ name, options, testFunction });
    }

    scenario.each = <T extends { name: string }>(parameterised: ParameterisedScenarioOptions<T>): void => {
        const { name, examples, options, test } = parameterised;
        refuseMisplaced(name);

        if (examples.length === 0) {
            throw new Error(`Parameterised scenario "${name}" has no examples`);
        }

        const duplicateExampleNames = duplicateNames(examples.map((x) => x.name));

        if (duplicateExampleNames.length !== 0) {
            throw new Error(
                `Parameterised scenario "${name}" has duplicate example names: "${duplicateExampleNames.join('", "')}"`,
            );
        }

        bindings.push({
            name,
            options,
            // Unwrapped: a wrapper would drop the `this` the driver binds.
            examples: examples.map((example) => ({ name: example.name, example, testFunction: test as ScenarioTestFunction })),
        });
    };

    return scenario;
};

const loggingScopeAt = (coordinates: Coordinates): LoggingScope => ({ coordinates, executionId: null, spanId: null });

type Registering = { callback: 'feature' | 'rule' | null };

const refusePromise = (callback: NonNullable<Registering['callback']>, returned: unknown): void => {
    if (typeof (returned as PromiseLike<unknown> | undefined)?.then === 'function') {
        // Unhandled, a rejection after the first await would displace this refusal: Playwright's loader dies on it (1.63.0).
        (returned as PromiseLike<unknown>).then(undefined, () => undefined);
        throw new Error(`The ${callback} callback returned a promise: register its tests synchronously`);
    }
};

const spanFunctionFor = (scope: LoggingScope, registering: Registering): SpanFunction => {
    const span = spanIn(scope);

    return (label, work) => {
        if (registering.callback !== null) {
            throw new Error(`span(${JSON.stringify(label)}) was called while the ${registering.callback} callback registers: call it in a hook or a test`);
        }

        return span(label, work);
    };
};

const runsAnything = (scenarios: ScenarioDefinition[]): boolean => scenarios.some((x) => x.execute);

const featureRuns = ({ scenarios, rules }: FeatureDefinition): boolean => runsAnything(scenarios) || rules.some((x) => runsAnything(x.scenarios));

// A path climbing out of the root can name a file outside the requirements set.
const featureFileAt = (featurePath: string, requirements: string): string | undefined => {
    const file = fileAt(featurePath, requirements);

    return isDeclared(file, requirements) && fs.existsSync(file) ? file : undefined;
};

/**
 * Defines an executable specification: binds the test file to the feature
 * file at its mirrored path, and registers the tests that implement its
 * scenarios.
 *
 * `featurePath` is the path the two files share below their roots, with
 * neither root nor suffix. Any other path fails the run as the file loads,
 * and so does a second `feature()` call in one test file.
 *
 * Every `scenario()` and `rule()` registered must match its counterpart in the
 * feature file, and every `scenario.each` example must match an Examples row.
 * A mismatch fails the run at load time, and the test file runs none of its
 * tests. A scenario in the feature file with no matching test does not fail the
 * run, so specifications can be written ahead of their implementation.
 *
 * The feature and rule callbacks register synchronously. A callback that returns
 * a promise fails the run, and a `scenario()` or `rule()` called after its
 * callback has returned throws.
 *
 * @param featurePath - the feature file's path below the requirements root, less its suffix.
 * @param callback - registers the feature's tests. It runs at load time, inside the
 * test framework's suite for the feature, so a hook declared in it attaches to that suite.
 *
 * @example
 * // tests/user-registration.spec.ts binds requirements/user-registration.feature
 * feature('user-registration', ({ scenario, rule }) => {
 *     scenario('New user signs up with valid details', async ({ given }) => {
 *         await registrationPage.load();
 *         given.met();
 *         await registrationPage.submit({ email: 'new@example.com' });
 *     });
 * });
 */
export const feature = (featurePath: string, callback: (helpers: FeatureHelpers) => void): void => {
    // Read first: nothing below works in a process no run reached.
    const { tagExpression, requirements, tests } = getConfiguration();

    // The cast holds: the entry point that set this driver registers its native options.
    const driver = getDriver() as Driver<unknown[], NativeOptions>;

    const suiteFor = (runs: boolean) => (runs ? driver.suite : driver.skippedSuite);

    // Read only to name the suite and choose whether it runs. A path naming no file still registers one,
    // since only a collected suite is handed the test file the mirror check needs.
    const boundFile = featureFileAt(featurePath, requirements);
    const boundDefinition = boundFile === undefined ? undefined : getFeatureDefinition(boundFile, tagExpression);

    callsMade += 1;
    const call = callsMade;

    suiteFor(boundDefinition === undefined || featureRuns(boundDefinition))(boundDefinition?.name ?? featurePath, ({ file }) => {
        const laterCall = callsMade > call;
        const testFile = testFileOf(file);

        // Before the binding can fail: a file outside the test set answers for no feature, so it leaves no binding event.
        if (!isDeclared(file, tests)) {
            throw new Error(`Test file is not in the test set declared by the configuration file: "${tests}" [${testFile}]`);
        }

        const secondCall = filesBound.has(file) || laterCall;
        filesBound.add(file);

        // Failures are recorded under the mirrored feature, whatever the path names, so no file writes under another's feature.
        const mirroredPath = pathBelowRoot(file, tests);
        const featureFile = fileAt(mirroredPath, requirements);
        // The orphan check proved the mirrored file exists.
        const definition = getFeatureDefinition(featureFile, tagExpression);

        const featureName = definition.name;
        const { scenarios: scenarioDefinitions, rules: ruleDefinitions } = definition;
        const scenarioBindings: Binding[] = [];
        const featureScope = loggingScopeAt({ feature: featureName, rule: null, scenario: null, example: null });

        const bound: ScenarioCoordinates[] = [];
        const unimplemented: ScenarioCoordinates[] = [];

        // The latest execution of each test: a framework executing a test again opens a fresh one.
        const executions = new WeakMap<TestHandle, ExecutionState>();

        // Close on the last suite callback to finish, not this one. Vitest runs a nested suite's callback after its parent's returns.
        let openCallbacks = 1;
        let failed = false;

        // Records once. A throw in a suite callback Mocha ran inside its parent's reaches the parent's callback too.
        const fail = (error: unknown): never => {
            if (failed) {
                throw error;
            }

            failed = true;
            filesFailingBinding.add(file);
            const failure = appendSourcePath(error, testFile);
            emitAt(featureScope, { kind: 'binding', bound: [], unimplemented: [], failure: serialiseThrown(failure) });
            throw failure;
        };

        const runCallback = (body: () => void): void => {
            try {
                body();
                openCallbacks -= 1;

                // A second feature() call in the file can still follow on Mocha, Playwright and WebdriverIO.
                if (openCallbacks === 0 && !failed) {
                    queueMicrotask(() => {
                        if (!filesFailingBinding.has(file)) {
                            emitAt(featureScope, { kind: 'binding', bound, unimplemented, failure: null });
                        }
                    });
                }
            }
            catch (error) {
                fail(error);
            }
        };

        // The first test-ended hook to run for an execution writes its one test-ended event. Abandoned means the framework
        // finished with the test before its test function ended. A test a failing hook kept from running never started, so it has no execution and no test-ended event.
        const registerTestEndedHook = (): void => {
            driver.onTestEnded((context) => {
                const execution = executions.get(driver.testForHookContext(context));

                if (execution !== undefined && !execution.testEnded) {
                    execution.testEnded = true;
                    emitAt(execution.scope, { kind: 'test-ended', abandoned: !execution.functionEnded });
                }
            });
        };

        const nestedSuite = (name: string, body: () => void, runs = true): void => {
            openCallbacks += 1;
            suiteFor(runs)(name, () => runCallback(body));
        };

        runCallback(() => {
            if (secondCall) {
                throw new Error('feature() should be called once per test file: a test file binds one feature file');
            }

            if (featurePath !== mirroredPath) {
                throw new Error(`feature() should name "${mirroredPath}" instead of "${featurePath}"`);
            }

            registerTestEndedHook();

            // A rule callback is handed no `rule`, so nesting is reachable only by closing over this one.
            const registrationScope: RegistrationScope = { feature: featureName, rule: null };
            const registering: Registering = { callback: null };
            let featureCallbackReturned = false;

            // Outside every callback the call comes from a hook or a test, where no suite callback appends the test file.
            const refuseLate = (message: string): never => {
                const error = new Error(`${message}: register it while the callback runs`);
                throw registering.callback === null ? appendSourcePath(error, testFile) : error;
            };

            const refuseLateScenario = (name: string): never => refuseLate(`Scenario "${name}" is registered after its callback returned`);

            // A framework that prepares native arguments by name reads the function it registers, which is Exempla's,
            // so the test function's names travel with it.
            const registerTest = (coordinates: Coordinates, options: NativeOptions | undefined, testFunction: ScenarioTestFunction, bindingHelpers: object): void => {
                const argumentNames = driver.argumentNames(testFunction, [...HELPER_NAMES, ...Object.keys(bindingHelpers)]);

                const handle = driver.test(coordinates.example ?? coordinates.scenario!, { options, argumentNames }, async (...native) => {
                    if (filesFailingBinding.has(file)) {
                        driver.skip(native);
                    }

                    const execution: ExecutionState = { scope: { coordinates, executionId: randomUUID(), spanId: null }, functionEnded: false, testEnded: false };
                    executions.set(handle, execution);

                    await loggerControl.runInScope(execution.scope, async () => {
                        emit({ kind: 'test-started' });
                        await runScenarioTest(driver, native, testFunction, bindingHelpers, execution);
                    });
                });
            };

            const registerPlaceholder = (coordinates: ScenarioCoordinates): void => {
                unimplemented.push(coordinates);
                driver.placeholder(`${coordinates.example ?? coordinates.scenario} (no test)`);
            };

            const registerUnimplementedScenario = (definition: ScenarioDefinition, rule: string | null): void => {
                const exampleNames = exampleNamesOf(definition);

                if (exampleNames.length === 0) {
                    registerPlaceholder({ rule, scenario: definition.name, example: null });
                    return;
                }

                nestedSuite(definition.name, () => {
                    for (const example of exampleNames) {
                        registerPlaceholder({ rule, scenario: definition.name, example });
                    }
                });
            };

            const registerScenario = (binding: ScenarioBinding, rule: string | null): void => {
                bound.push({ rule, scenario: binding.name, example: null });
                registerTest({ feature: featureName, rule, scenario: binding.name, example: null }, binding.options, binding.testFunction, {});
            };

            const registerParameterisedScenario = (binding: ParameterisedScenarioBinding, definition: ScenarioDefinition, rule: string | null): void => {
                nestedSuite(binding.name, () => {
                    for (const exampleName of exampleNamesOf(definition)) {
                        const example = binding.examples.find((x) => x.name === exampleName);

                        if (example) {
                            bound.push({ rule, scenario: binding.name, example: example.name });
                            registerTest({ feature: featureName, rule, scenario: binding.name, example: example.name }, binding.options, example.testFunction, { example: example.example });
                        }
                        else {
                            registerPlaceholder({ rule, scenario: binding.name, example: exampleName });
                        }
                    }
                });
            };

            const registerScenarios = (definitions: ScenarioDefinition[], bindings: Binding[], rule: string | null): void => {
                const matched = matchBindings(featureName, definitions, bindings);

                // Walk the definitions, not the bindings: feature-file order is the run's order.
                for (const definition of definitions.filter((x) => x.execute)) {
                    const match = matched.find((x) => x.definition === definition);

                    if (!match) {
                        registerUnimplementedScenario(definition, rule);
                        continue;
                    }

                    if ('examples' in match.binding) {
                        registerParameterisedScenario(match.binding, definition, rule);
                    }
                    else {
                        registerScenario(match.binding, rule);
                    }
                }
            };

            const scenario = createScenarioFunction(scenarioBindings, (name) => {
                if (registrationScope.rule) {
                    throw new Error(`Scenario "${name}" is registered inside rule "${registrationScope.rule}" through the feature's scenario: use the scenario the rule callback receives`);
                }

                if (featureCallbackReturned) {
                    refuseLateScenario(name);
                }
            });

            // Collected, not registered: the definition walk registers rule suites in feature-file order.
            type RuleBinding = { definition: RuleDefinition; callback: (helpers: RuleHelpers) => void };
            const ruleBindings: RuleBinding[] = [];

            function rule(ruleName: string, ruleCallback: (helpers: RuleHelpers) => void): void {
                if (registrationScope.rule) {
                    throw new Error(`Rule "${ruleName}" is registered inside another rule`);
                }

                if (featureCallbackReturned) {
                    refuseLate(`Rule "${ruleName}" is registered after the feature callback returned`);
                }

                const ruleDefinition = ruleDefinitions.find((x) => x.name === ruleName);

                if (!ruleDefinition) {
                    throw new Error(`Feature: "${registrationScope.feature}" contains rules with no matching rule in the feature file: "${ruleName}"`);
                }

                ruleBindings.push({ definition: ruleDefinition, callback: ruleCallback });
            }

            const registerRule = ({ definition: ruleDefinition, callback: ruleCallback }: RuleBinding): void => {
                const ruleName = ruleDefinition.name;
                const bindings: Binding[] = [];
                const ruleScope = loggingScopeAt({ feature: featureName, rule: ruleName, scenario: null, example: null });

                nestedSuite(ruleName, () => {
                    registerTestEndedHook();

                    // No reset on a throw. A throw in the callback stops the whole feature.
                    registrationScope.rule = ruleName;
                    let ruleCallbackReturned = false;
                    const ruleScenario = createScenarioFunction(bindings, (name) => {
                        if (ruleCallbackReturned) {
                            refuseLateScenario(name);
                        }
                    });

                    registering.callback = 'rule';
                    const returned: unknown = ruleCallback({ scenario: ruleScenario, span: spanFunctionFor(ruleScope, registering) });
                    registering.callback = null;
                    registrationScope.rule = null;
                    ruleCallbackReturned = true;
                    refusePromise('rule', returned);

                    registerScenarios(ruleDefinition.scenarios, bindings, ruleName);
                }, runsAnything(ruleDefinition.scenarios));
            };

            registering.callback = 'feature';
            const returned: unknown = callback({ scenario, rule, span: spanFunctionFor(featureScope, registering) });
            registering.callback = null;
            featureCallbackReturned = true;
            refusePromise('feature', returned);

            // Before the rule walk: Gherkin places a feature's own scenarios before its rules.
            registerScenarios(scenarioDefinitions, scenarioBindings, null);

            const duplicateRuleNames = duplicateNames(ruleBindings.map((x) => x.definition.name));

            if (duplicateRuleNames.length !== 0) {
                throw new Error(`Rules with duplicate names: "${duplicateRuleNames.join('", "')}"`);
            }

            for (const ruleDefinition of ruleDefinitions) {
                const ruleBinding = ruleBindings.find((x) => x.definition === ruleDefinition);

                if (ruleBinding) {
                    registerRule(ruleBinding);
                }
                else {
                    registerRule({ definition: ruleDefinition, callback: () => undefined });
                }
            }
        });
    });
};
