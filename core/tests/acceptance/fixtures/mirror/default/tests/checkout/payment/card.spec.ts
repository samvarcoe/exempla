import { feature } from '#exempla';
import { traceHook } from '../../../../../../../../../adapters/harness/src/trace.ts';

feature('checkout/payment/card', ({ scenario }) => {
    scenario('A scenario bound several directories deep', async ({ given }) => {
        traceHook('test ran');
        given.met();
    });
});
