import { feature } from '#exempla';

feature('span', ({ scenario }) => {
    scenario('Customer signs in', async ({ given, span }) => {
        given.met();
        span('Sign in', () => undefined);
    });
});
