import { feature } from '#exempla';

feature('unimplemented', ({ scenario }) => {
    scenario('Implemented scenario', async ({ given }) => {
        given.met();
    });

    // 'Unimplemented scenario' deliberately has no test.
});
