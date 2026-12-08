import { feature } from '#exempla';

feature('executed', ({ scenario }) => {
    scenario('An acceptance test is executed', async ({ given }) => {
        given.met();
    });
});
