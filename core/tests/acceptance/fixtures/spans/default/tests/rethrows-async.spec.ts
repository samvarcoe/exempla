import { feature } from '#exempla';
import { traceHook } from '../../../../../../../adapters/harness/src/trace.ts';

feature('rethrows-async', ({ scenario }) => {
    scenario('Asynchronous work that rejects', async ({ given, span }) => {
        given.met();
        const thrown = new Error('rethrows-async-breadcrumb');
        const returned = span('Reject', async (): Promise<void> => {
            throw thrown;
        });
        traceHook(`returned a promise: ${returned instanceof Promise}`);

        try {
            await returned;
            traceHook('promise resolved');
        }
        catch (caught) {
            traceHook('promise rejected');
            traceHook(`rejection value is the work's: ${caught === thrown}`);
        }
    });
});
