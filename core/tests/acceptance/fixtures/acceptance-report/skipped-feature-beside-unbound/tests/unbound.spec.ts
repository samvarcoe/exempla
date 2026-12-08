import { feature } from '#exempla';

feature('unbound', ({ scenario }) => {
    scenario('Scenario the run binds no test to', async ({ given }) => {
        given.met();
    });
});
