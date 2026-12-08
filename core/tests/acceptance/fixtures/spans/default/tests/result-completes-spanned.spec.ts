import { feature } from '#exempla';

const work = async (): Promise<void> => undefined;

feature('result-completes-spanned', ({ scenario }) => {
    scenario('A scenario', async ({ given, span }) => {
        given.met();
        await span('Wrapped work', () => work());
    });
});
