import { feature } from '#exempla';

feature('multiple-calls', ({ scenario }) => {
    scenario('Multiple marker calls', async ({ given }) => {
        given.met();
        given.met();
    });
});
