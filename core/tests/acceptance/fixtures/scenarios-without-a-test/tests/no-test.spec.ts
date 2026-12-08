import { feature } from '#exempla';

feature('no-test', ({ scenario }) => {
    scenario('Implemented scenario', async ({ given }) => {
        given.met();
    });

    // 'Unimplemented scenario' deliberately has no test.
});
