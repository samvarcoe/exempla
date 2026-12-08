import { feature } from '#exempla';

feature('alpha', ({ scenario }) => {
    scenario('A scenario under the first directory', async ({ given }) => {
        given.met();
    });
});
