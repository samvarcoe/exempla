import { feature } from '#exempla';

const work = async (): Promise<void> => {
    throw new Error('result-throws-before-met-breadcrumb');
};

feature('result-throws-before-met-spanned', ({ scenario }) => {
    scenario('A scenario', async ({ given, span }) => {
        await span('Wrapped work', () => work());
        given.met();
    });
});
