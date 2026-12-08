import { feature } from '#exempla';

feature('external', ({ scenario }) => {
    scenario('A scenario under a root outside the working directory', async ({ given }) => {
        given.met();
    });
});
