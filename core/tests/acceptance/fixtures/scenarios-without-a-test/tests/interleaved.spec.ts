import { feature } from '#exempla';

// 'Second scenario' and 'Fourth scenario' deliberately have no tests.
feature('interleaved', ({ scenario }) => {
    scenario('First scenario', async ({ given }) => {
        given.met();
    });

    scenario('Third scenario', async ({ given }) => {
        given.met();
    });
});
