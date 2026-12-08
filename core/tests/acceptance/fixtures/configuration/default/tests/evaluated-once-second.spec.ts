import { feature } from '#exempla';

feature('evaluated-once-second', ({ scenario }) => {
    scenario('A scenario', async ({ given }) => {
        given.met();
    });
});
