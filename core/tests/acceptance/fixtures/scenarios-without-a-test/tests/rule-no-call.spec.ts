import { feature } from '#exempla';

feature('rule-no-call', ({ scenario }) => {
    scenario('Implemented scenario', async ({ given }) => {
        given.met();
    });

    // 'An unimplemented rule' deliberately has no rule() call.
});
