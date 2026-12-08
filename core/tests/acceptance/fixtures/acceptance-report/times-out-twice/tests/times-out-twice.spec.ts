import { feature } from '#exempla';

feature('times-out-twice', ({ scenario }) => {
    scenario('Timing out twice scenario', async ({ given }) => {
        given.met();
        await new Promise(() => undefined);
    });
});
