import { feature } from '#exempla';

const work = (): Promise<void> => new Promise(() => undefined);

feature('result-exceeds-timeout-spanned', ({ scenario }) => {
    scenario('A scenario', async ({ given, span }) => {
        given.met();
        await span('Wrapped work', () => work());
    });
});
