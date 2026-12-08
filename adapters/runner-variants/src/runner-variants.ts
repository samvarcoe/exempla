import { createRequire } from 'node:module';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';
import Mocha from 'mocha';
import type { Suite } from 'mocha';
import { MATRIX, RUNNER_VARIANTS_INTERFACE, nameOf, selectRunnerVariant, selectedIn } from '../../harness/src/runner-variant.ts';
import type { RunnerVariant } from '../../harness/src/runner-variant.ts';

// The parallel runner hands a worker a file path alone, so the variant goes on the path as a
// tag. The worker loads the untagged path, so every test is filed under the real one.
const TAG = '?runner-variant=';

const queued = (file: string, variant: RunnerVariant): string => `${file}${TAG}${nameOf(variant)}`;

const unqueued = (item: string): { file: string; variant: RunnerVariant } | undefined => {
    const at = item.lastIndexOf(TAG);
    const variant = MATRIX.find((candidate) => nameOf(candidate) === item.slice(at + TAG.length));

    return at === -1 || variant === undefined ? undefined : { file: item.slice(0, at), variant };
};

const bound = new WeakSet<Suite>();

const runnerVariants = (root: Suite): void => {
    (globalThis as Record<string, unknown>)[RUNNER_VARIANTS_INTERFACE] = true;
    bound.add(root);
};

// Mocha's CLI, its parallel workers and Stryker's runner all load files through `loadFilesAsync`.
// Mocha's types omit its options and `lazyLoadFiles`, which stops `run` loading the files again.
type Loading = Mocha & { lazyLoadFiles: (enabled: boolean) => void };

const loadFilesAsync = Mocha.prototype.loadFilesAsync as (this: Loading, ...args: unknown[]) => Promise<void>;

Mocha.prototype.loadFilesAsync = async function (this: Loading, ...args: unknown[]): Promise<void> {
    if (!bound.has(this.suite)) {
        return loadFilesAsync.apply(this, args);
    }

    // Read the variant list here, not in the interface, where Mocha drops a throw's message.
    const item = this.files.length === 1 ? unqueued(this.files[0]) : undefined;
    const loads = item === undefined
        ? selectedIn(process.env).map((variant) => ({ variant, files: this.files }))
        : [{ variant: item.variant, files: [item.file] }];

    this.lazyLoadFiles(true);

    for (const { variant, files } of loads) {
        const name = nameOf(variant);
        const suite = Mocha.Suite.create(this.suite, `[${name}]`);

        // Selected again as the suite runs: loading leaves the last variant selected.
        suite.beforeAll(() => selectRunnerVariant(variant));
        Mocha.interfaces.bdd(suite);
        selectRunnerVariant(variant);

        for (const file of files) {
            suite.emit(Mocha.Suite.constants.EVENT_FILE_PRE_REQUIRE, globalThis, file, this);
            const loaded: unknown = await import(`${pathToFileURL(path.resolve(file)).href}?runner-variant=${name}`);
            suite.emit(Mocha.Suite.constants.EVENT_FILE_REQUIRE, loaded, file, this);
            suite.emit(Mocha.Suite.constants.EVENT_FILE_POST_REQUIRE, globalThis, file, this);
        }
    }
};

// Mocha declares no types for the parallel runner. Resolved from here, so it is the Mocha copy this
// module patches.
type Runner = { suite: Suite; run: (this: Runner, callback: unknown, input?: { files?: string[]; options?: unknown }) => Runner };

const ParallelBufferedRunner = createRequire(import.meta.url)('mocha/lib/nodejs/parallel-buffered-runner.js') as { prototype: Runner };

const run = ParallelBufferedRunner.prototype.run;

ParallelBufferedRunner.prototype.run = function (this: Runner, callback, input = {}): Runner {
    if (!bound.has(this.suite)) {
        return run.call(this, callback, input);
    }

    const files = input.files ?? [];
    const items = selectedIn(process.env).flatMap((variant) => files.map((file) => queued(file, variant)));

    return run.call(this, callback, { ...input, files: items });
};

(Mocha.interfaces as Record<string, (suite: Suite) => void>)['runner-variants'] = runnerVariants;
