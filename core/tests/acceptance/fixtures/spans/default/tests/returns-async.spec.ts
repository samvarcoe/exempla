import { feature } from '#exempla';
import { traceHook } from '../../../../../../../adapters/harness/src/trace.ts';

feature('returns-async', ({ scenario }) => {
    scenario('Asynchronous work', async ({ given, span }) => {
        given.met();
        const release = Promise.withResolvers<void>();
        const returned = span('Compute the total', async () => {
            await release.promise;
            traceHook('work settles');
            return 42;
        });
        traceHook(`returned a promise: ${returned instanceof Promise}`);
        release.resolve();
        traceHook(`resolved to: ${await returned}`);
    });
});
