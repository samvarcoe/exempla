import { feature } from '#exempla';

feature('unimplemented-rule', ({ scenario }) => {
    scenario('Implemented scenario', async ({ given }) => {
        given.met();
    });

    // 'An unimplemented rule' deliberately has no rule() call.
});
