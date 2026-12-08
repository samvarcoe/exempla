import { feature } from '#exempla';

const work = async (): Promise<void> => {
    throw new Error('result-throws-after-met-breadcrumb');
};

feature('result-throws-after-met-spanned', ({ scenario }) => {
    scenario('A scenario', async ({ given, span }) => {
        given.met();
        await span('Wrapped work', () => work());
    });
});
