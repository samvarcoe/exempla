import { randomUUID } from 'node:crypto';
import util from 'node:util';

import type { LoggingScope } from '../../utils/logger/src/index.ts';
import { logger, loggerControl } from '../../utils/logger/src/index.ts';
import { serialiseThrown } from '../../utils/serialiser/src/index.ts';

import type { Driver } from '../../adapters/driver/src/index.ts';

import type { ThrownDetail } from './events.ts';
import { emit } from './stream.ts';
import type { GivenMarkers, NativeOptions, ScenarioTestFunction, SpanFunction, SpanHelpers } from './types.ts';

export type ExecutionState = { scope: LoggingScope; functionEnded: boolean; testEnded: boolean };

class DeclaredUnmet extends Error {
    readonly reason: string;

    constructor(reason: string) {
        super(reason);
        this.reason = reason;
    }
}

const NO_SKIP_REASON = 'native skip called during test -- use given.unmet(reason) if you would like to annotate skipped tests';

// What core records, and throws as the test function ends, for a value thrown in it.
type Settle = (thrown: unknown) => unknown;

type SpanEnding
    = | { ended: 'returned' | 'given-unmet' }
      | { ended: 'threw'; error: ThrownDetail };

const isPromiseLike = (value: unknown): value is PromiseLike<unknown> => typeof (value as PromiseLike<unknown> | null)?.then === 'function';

export const spanIn = (scope: LoggingScope, settle: Settle = (thrown) => thrown, parentId: string | null = null): SpanFunction => <T>(label: string, work: (helpers: SpanHelpers) => T): T => {
    if (typeof label !== 'string' || label.trim() === '') {
        throw new Error(`A span's label must be a non-empty string, received: ${JSON.stringify(label)}`);
    }

    const spanId = randomUUID();

    return loggerControl.runInScope({ ...scope, spanId }, () => {
        emit({ kind: 'span-started', label, parentId });

        const endSpan = (ending: SpanEnding): void => emit({ kind: 'span-ended', ...ending });

        const endSpanThrown = (thrown: unknown): never => {
            const error = settle(thrown);

            endSpan(error instanceof DeclaredUnmet ? { ended: 'given-unmet' } : { ended: 'threw', error: serialiseThrown(error) });
            throw thrown;
        };

        let result: T;

        try {
            result = work({ span: spanIn(scope, settle, spanId) });
        }
        catch (error) {
            return endSpanThrown(error);
        }

        // Synchronous work stays synchronous: an unawaited async span would turn a throw into an unhandled rejection, and the test would pass.
        if (isPromiseLike(result)) {
            return Promise.resolve(result).then((value) => {
                endSpan({ ended: 'returned' });
                return value;
            }, endSpanThrown) as T;
        }

        endSpan({ ended: 'returned' });
        return result;
    });
};

type FunctionEnding
    = | { ended: 'returned' | 'given-unmet' }
      | { ended: 'threw'; phase: 'given' | 'behaviour'; error: ThrownDetail };

// The binding's helpers join Exempla's: an example's row.
export const runScenarioTest = async (driver: Driver<unknown[], NativeOptions>, native: unknown[], testFunction: ScenarioTestFunction, bindingHelpers: object, execution: ExecutionState): Promise<void> => {
    // An object, not a bare `let`. TypeScript narrows a `let` reassigned only in a closure to its
    // initialiser, which would break the phase checks below.
    const state: { phase: 'given' | 'behaviour'; thrownAtBoundary?: unknown } = { phase: 'given' };

    // Mark the function ended only at emission: the framework finishing with the test mid-function must read the test function as still running.
    const endFunction = (ending: FunctionEnding): void => {
        execution.functionEnded = true;
        emit({ kind: 'test-function-ended', ...ending });
    };

    // Each boundary throws all the framework holds, so nothing held predates the previous boundary.
    const failedChecks = (...thrown: unknown[]): unknown[] => [...driver.heldFailures(native), ...thrown];

    // A sole failed check as itself, several together.
    const asOne = (failures: unknown[]): unknown => failures.length === 1 ? failures[0] : new AggregateError(failures, `${failures.length} failed checks`);

    const throwHeldFailures = (): void => {
        const held = failedChecks();

        if (held.length > 0) {
            state.thrownAtBoundary = asOne(held);
            throw state.thrownAtBoundary;
        }
    };

    // The first span a skip leaves settles it for every later one: once cancelled, the skip reads as no skip.
    const settledSkips = new Map<unknown, unknown>();

    // The framework's own skip is a declaration before the marker, and refused after it. A skip that does not
    // stand is cancelled, so the runner rules on what core throws in its place.
    const settleSkip = (thrown: unknown): unknown => {
        const skip = driver.heldSkip(native, thrown);

        if (skip === null) {
            return thrown;
        }

        if (state.phase === 'behaviour') {
            driver.cancelSkip(native);
            return new Error('A native skip may not be called after given.met()');
        }

        const held = failedChecks();

        if (held.length > 0) {
            driver.cancelSkip(native);
            state.thrownAtBoundary = asOne(held);
            return state.thrownAtBoundary;
        }

        const reason = skip.reason ?? NO_SKIP_REASON;

        emit({ kind: 'given-unmet', reason });
        return new DeclaredUnmet(reason);
    };

    const settle: Settle = (thrown) => {
        if (settledSkips.has(thrown)) {
            return settledSkips.get(thrown);
        }

        settledSkips.set(thrown, settleSkip(thrown));
        return settledSkips.get(thrown);
    };

    const given: GivenMarkers = {
        met(): void {
            if (state.phase === 'behaviour') {
                throw new Error('given.met() may only be called once per test');
            }
            throwHeldFailures();
            state.phase = 'behaviour';
            emit({ kind: 'given-met' });
            logger.debug('Scenario precondition met, continuing with test');
        },
        unmet(reason: string): never {
            if (state.phase === 'behaviour') {
                throw new Error('given.unmet() may not be called after given.met()');
            }
            throwHeldFailures();
            emit({ kind: 'given-unmet', reason });
            throw new DeclaredUnmet(reason);
        },
    };

    try {
        await driver.callWithHelpers(testFunction, { given, span: spanIn(execution.scope, settle), ...bindingHelpers }, native);

        if (state.phase === 'behaviour') {
            throwHeldFailures();
        }
    }
    catch (thrown) {
        const caught = settle(thrown);
        // A boundary's throw already carries what was held before it.
        const error = caught === state.thrownAtBoundary ? caught : asOne(failedChecks(caught));

        if (state.phase === 'behaviour') {
            endFunction({ ended: 'threw', phase: 'behaviour', error: serialiseThrown(error) });
            throw error;
        }

        // The values go in the messages, not as detail: the events beside them already carry them structured.
        if (error instanceof DeclaredUnmet) {
            logger.warn(`Test skipped because the test precondition was declared unmet: ${error.reason}`);
            endFunction({ ended: 'given-unmet' });

            // The framework's own skip ends on its own signal, which carries what the runner shows of it.
            if (error !== thrown) {
                throw thrown;
            }

            driver.skip(native);
        }

        logger.error(util.format('Test blocked before the test precondition was met:', error));
        endFunction({ ended: 'threw', phase: 'given', error: serialiseThrown(error) });
        throw error;
    }

    if (state.phase === 'given') {
        const error = asOne(failedChecks(new Error('given.met() was not called during test')));
        endFunction({ ended: 'threw', phase: 'behaviour', error: serialiseThrown(error) });
        throw error;
    }

    endFunction({ ended: 'returned' });
};
