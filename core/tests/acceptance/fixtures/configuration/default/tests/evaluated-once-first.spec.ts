import { feature } from '#exempla';

feature('evaluated-once-first', ({ scenario }) => {
    scenario('A scenario', async ({ given }) => {
        given.met();
    });
});
