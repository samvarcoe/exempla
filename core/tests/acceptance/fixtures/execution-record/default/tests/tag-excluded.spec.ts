import { feature } from '#exempla';

feature('tag-excluded', ({ scenario }) => {
    scenario('Executed scenario', async ({ given }) => {
        given.met();
    });

    // 'Filtered unimplemented scenario' deliberately has no test.
    scenario('Filtered implemented scenario', async ({ given }) => {
        given.met();
    });
});
