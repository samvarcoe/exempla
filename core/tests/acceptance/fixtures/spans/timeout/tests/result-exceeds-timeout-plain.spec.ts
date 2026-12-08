import { feature } from '#exempla';

const work = (): Promise<void> => new Promise(() => undefined);

feature('result-exceeds-timeout-plain', ({ scenario }) => {
    scenario('A scenario', async ({ given }) => {
        given.met();
        await work();
    });
});
