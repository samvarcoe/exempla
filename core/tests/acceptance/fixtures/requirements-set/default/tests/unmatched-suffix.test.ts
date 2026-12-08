import { feature } from '#exempla';

feature('unmatched-suffix', ({ scenario }) => {
    scenario('A scenario beside a file of another suffix', async ({ given }) => {
        given.met();
    });
});
