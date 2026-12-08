import { feature } from '#exempla';

feature('span-never-concludes', ({ scenario }) => {
    scenario('A scenario', async ({ given, span }) => {
        given.met();
        await span('Wait for the payment', () => new Promise(() => undefined));
    });
});
