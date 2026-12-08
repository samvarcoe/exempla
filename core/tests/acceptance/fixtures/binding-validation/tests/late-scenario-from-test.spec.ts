import { feature } from '#exempla';

feature('late-scenario-from-test', ({ scenario }) => {
    scenario('Registering', async ({ given }) => {
        given.met();
        scenario('Late', async () => undefined);
    });
});
