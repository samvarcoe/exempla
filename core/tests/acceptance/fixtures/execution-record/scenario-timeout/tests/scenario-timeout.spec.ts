import { feature } from '#exempla';

feature('scenario-timeout', ({ scenario }) => {
    scenario('Timing out scenario', async ({ given }) => {
        given.met();
        await new Promise(() => undefined);
    });
});
