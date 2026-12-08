import { feature } from '#exempla';

feature('all-excluded', ({ scenario }) => {
    scenario('First excluded scenario', async ({ given }) => {
        given.met();
    });

    scenario('Second excluded scenario', async ({ given }) => {
        given.met();
    });
});
