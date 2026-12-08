// The absolute path of the file the suite belongs to.
export type SuiteContext = { file: string };

// Compared by identity; the name is diagnostic only.
export interface TestHandle {
    readonly name: string;
}

export type TestRegistration<NativeOptions> = {
    options?: NativeOptions;
    // A test that names none asks for none.
    argumentNames?: string[];
};

export type HeldSkip = { reason: string | undefined };

export type ArgumentReader = (...parameters: never[]) => unknown;

// driver.feature specifies every member, and every driver meets all of them.
export interface Driver<NativeArguments extends unknown[] = unknown[], NativeOptions = unknown, HookContext = unknown> {
    suite(name: string, callback: (suite: SuiteContext) => void): void;
    skippedSuite(name: string, callback: (suite: SuiteContext) => void): void;
    argumentNames(fn: ArgumentReader, own: string[]): string[];
    test(name: string, registration: TestRegistration<NativeOptions>, fn: (...native: NativeArguments) => Promise<void>): TestHandle;
    placeholder(name: string): void;

    callWithHelpers(fn: (...parameters: never[]) => unknown, helpers: object, native: NativeArguments): unknown;

    onTestEnded(fn: (context: HookContext) => void): void;

    testForHookContext(context: HookContext): TestHandle;
    skip(native: NativeArguments): never;
    heldFailures(native: NativeArguments): Error[];
    // Read as a throw leaves the test function, so a framework that keeps a skip's reason only on the thrown value is handed it.
    heldSkip(native: NativeArguments, thrown: unknown): HeldSkip | null;
    cancelSkip(native: NativeArguments): void;
}
