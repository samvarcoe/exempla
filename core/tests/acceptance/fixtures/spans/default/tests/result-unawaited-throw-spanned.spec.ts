import { feature } from '#exempla';

const work = (): void => {
    throw new Error('result-unawaited-throw-breadcrumb');
};

feature('result-unawaited-throw-spanned', ({ scenario }) => {
    scenario('A scenario', async ({ given, span }) => {
        given.met();
        span('Wrapped work', () => work());
    });
});
