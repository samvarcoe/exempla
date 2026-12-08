import { feature } from '#exempla';
import { traceHook } from '../../../../../../../adapters/harness/src/trace.ts';

feature('rethrows-sync', ({ scenario }) => {
    scenario('Synchronous work that throws', ({ given, span }) => {
        given.met();
        const thrown = new Error('rethrows-sync-breadcrumb');

        try {
            span('Throw', (): void => {
                throw thrown;
            });
            traceHook('span returned');
        }
        catch (caught) {
            traceHook('span threw synchronously');
            traceHook(`thrown value is the work's: ${caught === thrown}`);
        }
    });
});
