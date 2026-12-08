import { feature } from '#exempla';
import { traceHook } from '../../../../../../../adapters/harness/src/trace.ts';

feature('invalid-label', ({ scenario }) => {
    scenario('Empty string label', ({ given, span }) => {
        given.met();
        span('', () => traceHook('work ran: Empty string label'));
    });

    scenario('Whitespace only label', ({ given, span }) => {
        given.met();
        span('   ', () => traceHook('work ran: Whitespace only label'));
    });

    scenario('Non-string label', ({ given, span }) => {
        given.met();
        span(42 as unknown as string, () => traceHook('work ran: Non-string label'));
    });
});
