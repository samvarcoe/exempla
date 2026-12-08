import { feature } from '#exempla';

feature('result-declares-unmet-spanned', ({ scenario }) => {
    scenario('A scenario', async ({ given, span }) => {
        span('Wrapped work', () => given.unmet('result-declares-unmet-reason'));
    });
});
