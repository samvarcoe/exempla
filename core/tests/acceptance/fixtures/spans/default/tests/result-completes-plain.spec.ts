import { feature } from '#exempla';

const work = async (): Promise<void> => undefined;

feature('result-completes-plain', ({ scenario }) => {
    scenario('A scenario', async ({ given }) => {
        given.met();
        await work();
    });
});
