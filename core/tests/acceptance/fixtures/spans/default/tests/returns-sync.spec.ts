import { feature } from '#exempla';
import { traceHook } from '../../../../../../../adapters/harness/src/trace.ts';

feature('returns-sync', ({ scenario }) => {
    scenario('Synchronous work', ({ given, span }) => {
        given.met();
        const returned: unknown = span('Compute the total', () => 42);
        traceHook(`returned a promise: ${returned instanceof Promise}`);
        traceHook(`returned: ${String(returned)}`);
    });
});
