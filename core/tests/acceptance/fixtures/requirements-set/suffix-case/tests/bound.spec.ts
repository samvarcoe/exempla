import { feature } from '#exempla';

feature('bound', ({ scenario }) => {
    scenario('A bound scenario', async ({ given }) => {
        given.met();
    });
});
