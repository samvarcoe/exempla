import { feature } from '#exempla';

feature('passing-beside-unimplemented', ({ scenario }) => {
    scenario('Passing scenario', async ({ given }) => {
        given.met();
    });

    // 'Unimplemented scenario' deliberately has no test.
});
