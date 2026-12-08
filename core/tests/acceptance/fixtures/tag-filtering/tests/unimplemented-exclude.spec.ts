import { feature } from '#exempla';

feature('unimplemented-exclude', ({ scenario }) => {
    scenario('Anchor scenario', async ({ given }) => {
        given.met();
    });

    // 'Excluded planned scenario' deliberately has no test.
});
