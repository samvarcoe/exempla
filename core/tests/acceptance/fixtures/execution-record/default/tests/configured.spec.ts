import { feature } from '#exempla';

feature('configured', ({ scenario }) => {
    scenario('A scenario', async ({ given }) => {
        given.met();
    });
});
