import { feature } from '#exempla';

feature('nested-spans', ({ scenario }) => {
    scenario('Customer signs in', ({ given, span }) => {
        given.met();
        span('Sign in', ({ span }) => {
            span('Request a token', ({ span }) => {
                span('Fetch the nonce', () => undefined);
            });
        });
    });
});
