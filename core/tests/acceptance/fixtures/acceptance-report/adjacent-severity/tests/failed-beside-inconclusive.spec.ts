import { feature } from '#exempla';

feature('failed-beside-inconclusive', ({ scenario }) => {
    scenario('Failing scenario', async ({ given }) => {
        given.met();
        throw new Error('every attempt fails');
    });

    scenario('Timing out scenario', async ({ given }) => {
        given.met();
        await new Promise(() => undefined);
    });
});
