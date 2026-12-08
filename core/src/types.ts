/**
 * The registry of native types, keyed by runner. Each entry point adds its framework's native
 * `test` function type and its `options` when its subpath is named in tsconfig `types`.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- augmented by each entry point's declarations
export interface NativeTypes {}

type TestOf<Entry> = Entry extends { test: infer Test extends (...native: never[]) => unknown } ? Test : never;
type OptionsOf<Entry> = Entry extends { options: infer Options } ? Options : never;

// The union of every named framework's test function, so each type below is the union of theirs.
type NativeTest = keyof NativeTypes extends never ? (this: unknown, ...native: unknown[]) => unknown : TestOf<NativeTypes[keyof NativeTypes]>;

/**
 * What the framework hands a native test function as parameters. Vitest hands its context, for
 * `exempla/vitest`. Mocha hands none, for `exempla/mocha`, and binds its context to `this`. What
 * they offer is the framework's promise, never Exempla's.
 */
export type NativeArguments = Parameters<NativeTest>;

/**
 * What the framework takes when a native test is registered. That is Vitest's test options for
 * `exempla/vitest`, none for `exempla/mocha`, and `unknown` when no entry point is named.
 */
export type NativeOptions = keyof NativeTypes extends never ? unknown : OptionsOf<NativeTypes[keyof NativeTypes]>;

type NativeThis = ThisParameterType<NativeTest>;

// Exempla's helpers join the first native argument, and stand alone where the framework hands none.
type FirstOf<Arguments> = Arguments extends [infer First, ...unknown[]] ? First : unknown;
type RestOf<Arguments> = Arguments extends [unknown, ...infer Rest] ? Rest : [];

type IsUnion<T, Whole = T> = T extends unknown ? ([Whole] extends [T] ? false : true) : never;
type HeadOf<Rests> = Rests extends [infer Head, ...unknown[]] ? Head : never;
type TailOf<Rests> = Rests extends [unknown, ...infer Tail] ? Tail : [];
type OptionalRest<Rests> = [Rests] extends [[]] ? [] : [next?: HeadOf<Rests>, ...OptionalRest<TailOf<Rests>>];

// With several entry points named, each framework's rest joins a union of tuples. That union refuses a function
// declaring fewer parameters than the longest, so each position is optional, and holds what any framework hands there.
type NativeRest = true extends IsUnion<RestOf<NativeArguments>> ? OptionalRest<RestOf<NativeArguments>> : RestOf<NativeArguments>;

/**
 * A scenario's test function. Like a native test function, it is handed `Helpers` among its test's
 * {@link NativeArguments}, and the framework's `this`. It may be synchronous or async, and Exempla awaits it either way.
 */
export type ScenarioFunctionOf<Helpers> = (this: NativeThis, first: Helpers & FirstOf<NativeArguments>, ...rest: NativeRest) => void | Promise<void>;

/** The precondition markers, available in every scenario's test function. */
export type GivenMarkers = {
    /**
     * Marks the boundary between a scenario's setup (its Given) and the
     * rest of its test function. An error thrown *before* this call blocks the test: the
     * precondition was not met, so the behaviour under test never ran. An
     * error thrown *after* it fails the test through the test framework's normal path.
     *
     * Mandatory and allowed exactly once per test. Omitting it fails the test
     * with `given.met() was not called during test`, and a second call throws.
     */
    met(): void;
    /**
     * Declares the precondition unmet: the test is skipped with the stated
     * reason and nothing after the call runs. Valid anywhere before
     * `given.met()`; declaring unmet after the precondition has been met is a
     * framework error.
     */
    unmet(reason: string): never;
};

/** The helpers passed to the work a span wraps. */
export type SpanHelpers = {
    /** Names a piece of work as a child of the span that handed it out. See {@link SpanFunction}. */
    span: SpanFunction;
};

/**
 * Names a piece of work. It runs `work`, and records its label, interval and
 * error on the execution record, with the logs written in it. The span attaches to the scope
 * whose callback handed this function out. Returns what `work` returns,
 * synchronously for synchronous work, and rethrows its error untouched. `label`
 * must be a non-empty string.
 */
export type SpanFunction = <T>(label: string, work: (helpers: SpanHelpers) => T) => T;

/**
 * The helpers passed to every scenario's test function.
 */
export type ScenarioHelpers = {
    /** The precondition markers. See {@link GivenMarkers}. */
    given: GivenMarkers;
    /** Names a piece of work on this execution. See {@link SpanFunction}. */
    span: SpanFunction;
};

/**
 * A scenario's test function, handed the {@link ScenarioHelpers} among its test's native arguments.
 */
export type ScenarioTestFunction = ScenarioFunctionOf<ScenarioHelpers>;

export type ScenarioBinding = { name: string; options: NativeOptions | undefined; testFunction: ScenarioTestFunction };

// The row reaches the test function in its helpers, as `example`.
export type ExampleBinding = { name: string; example: { name: string }; testFunction: ScenarioTestFunction };

export type ParameterisedScenarioBinding = { name: string; options: NativeOptions | undefined; examples: ExampleBinding[] };

export type Binding = ScenarioBinding | ParameterisedScenarioBinding;

/**
 * Options for `scenario.each`, a parameterised scenario that generates one
 * test per example.
 *
 * @typeParam T - the shape of each example row, which must include a `name`.
 */
export type ParameterisedScenarioOptions<T extends { name: string }> = {
    /** The scenario name. Must match a scenario in the feature file. */
    name: string;
    /**
     * One entry per generated test. Each example's `name` must match the
     * first-column cell of a row in the scenario's Examples table. Any extra
     * fields are passed through to `test` with full type inference.
     */
    examples: T[];
    /** The native options every example's test is registered with. See {@link NativeOptions}. */
    options?: NativeOptions;
    /** The test function, run once per example. See {@link ExampleTestFunction}. */
    test: ExampleTestFunction<T>;
};

/** The helpers passed to an example's test function: the scenario helpers and the example's row. */
export type ExampleHelpers<T extends { name: string }> = ScenarioHelpers & { example: T };

/**
 * An example's test function, handed the {@link ExampleHelpers} among its test's native arguments. The example's row is its `example`.
 */
export type ExampleTestFunction<T extends { name: string }> = ScenarioFunctionOf<ExampleHelpers<T>>;

/**
 * Registers a parameterised scenario, generating one test per example nested
 * in a suite named after the scenario. See
 * {@link ParameterisedScenarioOptions}.
 */
export type ParameterisedScenarioFunction = <T extends { name: string }>(options: ParameterisedScenarioOptions<T>) => void;

/**
 * Registers a scenario. Call it directly for a plain scenario, or
 * `scenario.each(...)` for a parameterised one.
 */
export type ScenarioFunction = {
    /**
     * Registers a plain scenario. `name` must match a scenario in the feature
     * file; a mismatch fails the run, and the test file runs none of its tests.
     */
    (name: string, testFunction: ScenarioTestFunction): void;
    /** Registers a plain scenario with the native options its test is registered with. See {@link NativeOptions}. */
    (name: string, options: NativeOptions, testFunction: ScenarioTestFunction): void;
    /** Registers a parameterised scenario. See {@link ParameterisedScenarioFunction}. */
    each: ParameterisedScenarioFunction;
};

/** The helpers passed to a `rule` callback. */
export type RuleHelpers = {
    /** Registers scenarios that belong to this rule. */
    scenario: ScenarioFunction;
    /** Names a piece of work on the rule, wherever it is called; refused while the callback registers. See {@link SpanFunction}. */
    span: SpanFunction;
};

/**
 * Groups scenarios under a business rule, mirroring a `Rule:` in the feature
 * file and creating a nested suite. `name` must match a rule in the
 * feature file.
 */
export type RuleFunction = (name: string, callback: (helpers: RuleHelpers) => void) => void;

/** The helpers passed to a `feature()` callback. */
export type FeatureHelpers = {
    /** Registers a top-level scenario. See {@link ScenarioFunction}. */
    scenario: ScenarioFunction;
    /** Groups scenarios under a business rule. See {@link RuleFunction}. */
    rule: RuleFunction;
    /** Names a piece of work on the feature, wherever it is called; refused while the callback registers. See {@link SpanFunction}. */
    span: SpanFunction;
};
